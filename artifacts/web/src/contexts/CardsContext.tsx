import { createContext, useContext, useEffect, useState, ReactNode, useRef, useCallback } from "react";
import { hasContent } from "../lib/cardContent";
import type { Card } from "@/lib/srs";
import { addDays, startOfDay } from "@/lib/srs";
import { beginAccountSync, createAccountSyncScope, isCurrentAccountSync } from "./accountSyncScope.js";
import { canClearPendingWrite, mergeDeletedIds, mergeSnapshots, sameCards, sameSnapshots, type CardSnapshot } from "@workspace/card-sync";

interface CardsContextType {
  cards: Card[];
  reviewedDays: string[];
  ready: boolean;
  addBlankCard: () => Card;
  draft: Card | null;
  saveDraft: (card: Card) => void;
  updateCard: (id: string, updates: Partial<Card>) => void;
  deleteCard: (id: string) => void;
  deleteManyCards: (ids: string[]) => void;
  recordReview: (id: string, patch: Partial<Card>) => void;
  recordReviewDay: () => void;
  importCards: (incoming: Card[]) => { added: number; merged: number };
  deduplicateCards: () => number;
  plan: PlanInfo | null;
  trialExpired: boolean;
  cardLimitBlocked: boolean;
  lastSyncAt: number | null;
  syncFailed: boolean;
  syncNow: () => void;
}

const CardsContext = createContext<CardsContextType | null>(null);
const LOCAL_KEY = "uchebnoe_cards_v2";
const REVIEW_EVENT_QUEUE_KEY = "uchebnoe_review_events_v1";
const API_URL = "/api/cards";
const REVIEW_EVENTS_URL = "/api/review-events";
const POLL_INTERVAL_MS = 5_000;
/** Красный «Нет соединения» включается только после стольких миллисекунд
 *  НЕПРЕРЫВНЫХ сбоев опроса — чтобы короткие моргания Wi-Fi не дёргали индикатор. */
const SYNC_FAIL_RED_MS = 60_000;
/** getToken (Clerk) может зависнуть навсегда после моргания сети — обрываем. */
const AUTH_TIMEOUT_MS = 10_000;
/** Страж-пёс слота опроса: если poll завис дольше этого, слот принудительно
 *  освобождается и следующий тик интервала начинает новый опрос (как в мобилке). */
const SYNC_STUCK_MS = 45_000;

let _authTokenGetter: (() => Promise<string | null>) | null = null;
export function setAuthTokenGetter(getter: () => Promise<string | null>) {
  _authTokenGetter = getter;
}

function userKey(base: string, userId?: string): string {
  return `${base}:${userId ?? "signed-out"}`;
}

export function clearCardsLocalCache(userId?: string) {
  localStorage.removeItem(userKey(LOCAL_KEY, userId));
  localStorage.removeItem(userKey(REVIEW_EVENT_QUEUE_KEY, userId));
  // Remove data written by versions that predated per-account storage.
  localStorage.removeItem(LOCAL_KEY);
  localStorage.removeItem(REVIEW_EVENT_QUEUE_KEY);
}

async function authHeaders(clientUserId?: string): Promise<Record<string, string>> {
  let token: string | null = null;
  if (_authTokenGetter) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      token = await Promise.race([
        _authTokenGetter(),
        new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), AUTH_TIMEOUT_MS); }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  if (!clientUserId || !token) throw new Error("Card sync requires an authenticated account");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(clientUserId ? { "X-Client-User-Id": clientUserId } : {}),
  };
}

export type PlanInfo = {
  plan: string;
  expired: boolean;
  trialDaysLeft: number | null;
  cardLimit: number | null;
  audioLimit: number | null;
};

type RemoteFetch = { data: RemoteData | null; plan: PlanInfo | null; blocked: boolean; unchanged: boolean; rev: number | null; failed: boolean };

class CardLimitError extends Error {}

type RemoteData = CardSnapshot<Card>;
type ReviewResult = "remember" | "forget" | "manual";
type ReviewEvent = {
  id: string;
  cardId: string;
  result: ReviewResult;
  device: "web";
  before: Partial<Card> & { reviewAt: number };
  after: Partial<Card> & { reviewAt: number };
  clientCreatedAt: number;
};

function scheduleSnapshot(card: Card): ReviewEvent["before"] {
  const { reviewAt, lastReviewAt, lastReviewResult, rememberCount, totalReviews, forgetCount, updatedAt } = card;
  return { reviewAt, lastReviewAt, lastReviewResult, rememberCount, totalReviews, forgetCount, updatedAt };
}

async function syncRequest(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

/** Сервер может отдать карточки сжатыми (gzip). Обычно браузер распаковывает такой
 * ответ сам, но некоторые антивирусы и прокси теряют пометку Content-Encoding, и тогда
 * приходят сырые сжатые байты. Читаем оба варианта. */
async function readJsonAnyEncoding(res: Response): Promise<any> {
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
    const text = await new Response(stream).text();
    return JSON.parse(text);
  }
  return JSON.parse(new TextDecoder().decode(buf));
}

async function pushReviewEvent(event: ReviewEvent, clientUserId?: string): Promise<void> {
  const headers = await authHeaders(clientUserId);
  const res = await syncRequest(REVIEW_EVENTS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({ events: [event] }),
  });
  if (!res.ok) throw new Error(`Review event HTTP ${res.status}`);
}

function loadReviewEventQueue(clientUserId?: string): ReviewEvent[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(userKey(REVIEW_EVENT_QUEUE_KEY, clientUserId)) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function flushReviewEventQueue(clientUserId?: string): Promise<void> {
  const queueKey = userKey(REVIEW_EVENT_QUEUE_KEY, clientUserId);
  const queued = loadReviewEventQueue(clientUserId);
  if (queued.length === 0) return;
  for (const event of queued) await pushReviewEvent(event, clientUserId);
  const sentIds = new Set(queued.map(event => event.id));
  const remaining = loadReviewEventQueue(clientUserId).filter(event => !sentIds.has(event.id));
  if (remaining.length === 0) localStorage.removeItem(queueKey);
  else localStorage.setItem(queueKey, JSON.stringify(remaining));
}

function logReviewEvent(event: ReviewEvent, clientUserId?: string): void {
  const queueKey = userKey(REVIEW_EVENT_QUEUE_KEY, clientUserId);
  const queued = loadReviewEventQueue(clientUserId);
  if (!queued.some(item => item.id === event.id)) {
    try {
      localStorage.setItem(queueKey, JSON.stringify([...queued, event]));
    } catch (err) {
      console.warn("Review event queue not stored locally", err);
    }
  }
  void flushReviewEventQueue(clientUserId).catch(() => {
    console.warn("История повторений ожидает синхронизации");
  });
}

async function fetchRemote(clientUserId?: string, rev: number | null = null): Promise<RemoteFetch> {
  try {
    const headers = await authHeaders(clientUserId);
    const url = API_URL + (rev != null ? "?rev=" + rev : "");
    const res = await syncRequest(url, { cache: "no-store", headers });
    if (res.status === 403) {
      let code: string | null = null;
      try { code = ((await res.json()) as { code?: string })?.code ?? null; } catch { code = null; }
      if (code === "TRIAL_EXPIRED") return { data: null, plan: null, blocked: true, unchanged: false, rev: null, failed: false };
    }
    if (!res.ok) return { data: null, plan: null, blocked: false, unchanged: false, rev: null, failed: true };
    const data = await readJsonAnyEncoding(res);
    if (data && data.unchanged === true) {
      return {
        data: null,
        plan: (data.plan as PlanInfo) || null,
        blocked: false,
        unchanged: true,
        rev: typeof data.rev === "number" ? data.rev : null,
        failed: false,
      };
    }
    if (!Array.isArray(data.cards)) return { data: null, plan: null, blocked: false, unchanged: false, rev: null, failed: true };
    return {
      data: {
        cards: data.cards as Card[],
        reviewedDays: (data.reviewedDays as string[]) || [],
        deletedIds: (data.deletedIds as string[]) || [],
      },
      plan: (data.plan as PlanInfo) || null,
      blocked: false,
      unchanged: false,
      rev: typeof data.rev === "number" ? data.rev : null,
      failed: false,
    };
  } catch {
    // Сеть недоступна / таймаут: это НЕ «нет изменений», а неудавшийся обмен.
    return { data: null, plan: null, blocked: false, unchanged: false, rev: null, failed: true };
  }
}

async function pushRemote(cards: Card[], reviewedDays: string[], deletedIds: string[], clientUserId?: string, baseRev: number | null = null): Promise<{ ok: boolean; rev: number | null; conflict: boolean }> {
  if (baseRev == null) return { ok: false, rev: null, conflict: true };
  const headers = await authHeaders(clientUserId);
  const raw = JSON.stringify(cards) + "\n@@UCHEBNOE@@\n" + JSON.stringify({ reviewedDays, deletedIds });
  const res = await syncRequest(API_URL, {
    method: "PUT",
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Base-Rev": String(baseRev), ...headers },
    body: raw,
  });
  if (res.ok) {
    let rev: number | null = null;
    try { rev = ((await res.json()) as { rev?: number })?.rev ?? null; } catch { rev = null; }
    return { ok: true, rev, conflict: false };
  }
  if (res.status === 409) return { ok: false, rev: null, conflict: true };
  if (res.status === 403) {
    let code: string | null = null;
    try { code = ((await res.json()) as { code?: string })?.code ?? null; } catch { code = null; }
    if (code === "CARD_LIMIT") throw new CardLimitError("Card limit reached");
  }
  throw new Error("Card sync HTTP " + res.status);
}

export async function requestAudioPlay(url: string): Promise<"ok" | "denied" | "unknown"> {
  try {
    const clean = url.split("?")[0];
    const match = clean.match(/\/api\/audio\/([A-Za-z0-9._-]+)$/);
    if (!match) return "unknown";
    const token = _authTokenGetter ? await _authTokenGetter() : null;
    if (!token) return "unknown";
    const res = await syncRequest("/api/audio-play", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: match[1] }),
    });
    if (res.ok) return "ok";
    let code: string | null = null;
    try { code = ((await res.json()) as { code?: string })?.code ?? null; } catch { code = null; }
    if (code === "AUDIO_LIMIT" || code === "TRIAL_EXPIRED") return "denied";
    return "unknown";
  } catch {
    return "unknown";
  }
}

type LocalData = CardSnapshot<Card>;

function loadLocal(clientUserId?: string): LocalData {
  const raw = localStorage.getItem(userKey(LOCAL_KEY, clientUserId));
  if (!raw) return { cards: [], reviewedDays: [], deletedIds: [] };
  try {
    const parsed = JSON.parse(raw);
    return {
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      reviewedDays: Array.isArray(parsed.reviewedDays) ? parsed.reviewedDays : [],
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
    };
  } catch {
    return { cards: [], reviewedDays: [], deletedIds: [] };
  }
}

function saveLocal(cards: Card[], reviewedDays: string[], deletedIds: string[], clientUserId?: string) {
  // Cache write only: on quota errors skip silently - data is recovered
  // from the server, and a throw here would abort a review record.
  try {
    localStorage.setItem(userKey(LOCAL_KEY, clientUserId), JSON.stringify({ cards, reviewedDays, deletedIds }));
  } catch {}
}

const DEMO_SEED: Card[] = (() => {
  const t = Date.now();
  const day = (n: number) => addDays(startOfDay(t), n);
  return [
    { id: "demo1", front: "A · apple\nhttps://linghammer.com/audio/demo-alphabet-en-a.mp3", back: "ei · la manzana\nhttps://linghammer.com/audio/demo-alphabet-es-a.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -30), reviewAt: day(0), rememberCount: 1, totalReviews: 3, lastReviewAt: addDays(t, -1), lastReviewResult: "remember" as const },
    { id: "demo2", front: "B · book\nhttps://linghammer.com/audio/demo-alphabet-en-b.mp3", back: "bi · el libro\nhttps://linghammer.com/audio/demo-alphabet-es-b.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -29), reviewAt: day(0), rememberCount: 0, totalReviews: 1, lastReviewAt: addDays(t, -2), lastReviewResult: "forget" as const },
    { id: "demo3", front: "C · cat\nhttps://linghammer.com/audio/demo-alphabet-en-c.mp3", back: "si · el gato\nhttps://linghammer.com/audio/demo-alphabet-es-c.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -28), reviewAt: day(0), rememberCount: 2, totalReviews: 4, lastReviewAt: addDays(t, -1), lastReviewResult: "remember" as const },
    { id: "demo4", front: "D · dog\nhttps://linghammer.com/audio/demo-alphabet-en-d.mp3", back: "di · el perro\nhttps://linghammer.com/audio/demo-alphabet-es-d.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -27), reviewAt: day(0), rememberCount: 1, totalReviews: 2 },
    { id: "demo5", front: "E · egg\nhttps://linghammer.com/audio/demo-alphabet-en-e.mp3", back: "i · el huevo\nhttps://linghammer.com/audio/demo-alphabet-es-e.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -26), reviewAt: day(0), rememberCount: 0, totalReviews: 1, lastReviewAt: addDays(t, -3), lastReviewResult: "forget" as const },
    { id: "demo6", front: "F · fish\nhttps://linghammer.com/audio/demo-alphabet-en-f.mp3", back: "ef · el pez\nhttps://linghammer.com/audio/demo-alphabet-es-f.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -25), reviewAt: day(-1), rememberCount: 1, totalReviews: 3, lastReviewAt: addDays(t, -5) },
    { id: "demo7", front: "G · girl\nhttps://linghammer.com/audio/demo-alphabet-en-g.mp3", back: "yi · la niña\nhttps://linghammer.com/audio/demo-alphabet-es-g.mp3?v=2", tags: ["alfabeto inglés"], createdAt: addDays(t, -24), reviewAt: day(-2), rememberCount: 0, totalReviews: 2 },
    { id: "demo8", front: "H · house\nhttps://linghammer.com/audio/demo-alphabet-en-h.mp3", back: "eich · la casa\nhttps://linghammer.com/audio/demo-alphabet-es-h.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -23), reviewAt: day(0), rememberCount: 2, totalReviews: 5, lastReviewAt: addDays(t, -1), lastReviewResult: "remember" as const },
    { id: "demo9", front: "I · ice\nhttps://linghammer.com/audio/demo-alphabet-en-i.mp3", back: "ai · el hielo\nhttps://linghammer.com/audio/demo-alphabet-es-i.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -22), reviewAt: day(0), rememberCount: 1, totalReviews: 2 },
    { id: "demo10", front: "J · juice\nhttps://linghammer.com/audio/demo-alphabet-en-j.mp3", back: "yei · el jugo\nhttps://linghammer.com/audio/demo-alphabet-es-j.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -21), reviewAt: day(0), rememberCount: 0, totalReviews: 1 },
    { id: "demo11", front: "K · key\nhttps://linghammer.com/audio/demo-alphabet-en-k.mp3", back: "kei · la llave\nhttps://linghammer.com/audio/demo-alphabet-es-k.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -20), reviewAt: day(0), rememberCount: 1, totalReviews: 3, lastReviewAt: addDays(t, -2), lastReviewResult: "remember" as const },
    { id: "demo12", front: "L · lamp\nhttps://linghammer.com/audio/demo-alphabet-en-l.mp3", back: "el · la lámpara\nhttps://linghammer.com/audio/demo-alphabet-es-l.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -19), reviewAt: day(4), rememberCount: 2, totalReviews: 5, lastReviewAt: addDays(t, -1) },
    { id: "demo13", front: "M · milk\nhttps://linghammer.com/audio/demo-alphabet-en-m.mp3", back: "em · la leche\nhttps://linghammer.com/audio/demo-alphabet-es-m.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -18), reviewAt: day(4), rememberCount: 3, totalReviews: 6, lastReviewAt: addDays(t, -1) },
    { id: "demo14", front: "N · nose\nhttps://linghammer.com/audio/demo-alphabet-en-n.mp3", back: "en · la nariz\nhttps://linghammer.com/audio/demo-alphabet-es-n.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -17), reviewAt: day(-1), rememberCount: 0, totalReviews: 2 },
    { id: "demo15", front: "O · orange\nhttps://linghammer.com/audio/demo-alphabet-en-o.mp3", back: "ou · la naranja\nhttps://linghammer.com/audio/demo-alphabet-es-o.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -16), reviewAt: day(0), rememberCount: 2, totalReviews: 4, lastReviewAt: addDays(t, -1), lastReviewResult: "remember" as const },
    { id: "demo16", front: "P · pen\nhttps://linghammer.com/audio/demo-alphabet-en-p.mp3", back: "pi · el bolígrafo\nhttps://linghammer.com/audio/demo-alphabet-es-p.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -15), reviewAt: day(0), rememberCount: 1, totalReviews: 2 },
    { id: "demo17", front: "Q · queen\nhttps://linghammer.com/audio/demo-alphabet-en-q.mp3", back: "kiu · la reina\nhttps://linghammer.com/audio/demo-alphabet-es-q.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -14), reviewAt: day(0), rememberCount: 0, totalReviews: 1, lastReviewAt: addDays(t, -2), lastReviewResult: "forget" as const },
    { id: "demo18", front: "R · rain\nhttps://linghammer.com/audio/demo-alphabet-en-r.mp3", back: "ar · la lluvia\nhttps://linghammer.com/audio/demo-alphabet-es-r.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -13), reviewAt: day(0), rememberCount: 1, totalReviews: 3, lastReviewAt: addDays(t, -1), lastReviewResult: "remember" as const },
    { id: "demo19", front: "S · sun\nhttps://linghammer.com/audio/demo-alphabet-en-s.mp3", back: "es · el sol\nhttps://linghammer.com/audio/demo-alphabet-es-s.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -12), reviewAt: day(0), rememberCount: 2, totalReviews: 5, lastReviewAt: addDays(t, -1), lastReviewResult: "remember" as const },
    { id: "demo20", front: "T · tree\nhttps://linghammer.com/audio/demo-alphabet-en-t.mp3", back: "ti · el árbol\nhttps://linghammer.com/audio/demo-alphabet-es-t.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -11), reviewAt: day(4), rememberCount: 2, totalReviews: 4, lastReviewAt: addDays(t, -1) },
    { id: "demo21", front: "U · umbrella\nhttps://linghammer.com/audio/demo-alphabet-en-u.mp3", back: "iu · el paraguas\nhttps://linghammer.com/audio/demo-alphabet-es-u.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -10), reviewAt: day(4), rememberCount: 3, totalReviews: 7, lastReviewAt: addDays(t, -1) },
    { id: "demo22", front: "V · voice\nhttps://linghammer.com/audio/demo-alphabet-en-v.mp3", back: "vi · la voz\nhttps://linghammer.com/audio/demo-alphabet-es-v.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -9), reviewAt: day(25), rememberCount: 4, totalReviews: 9 },
    { id: "demo23", front: "W · water\nhttps://linghammer.com/audio/demo-alphabet-en-w.mp3", back: "dábliu · el agua\nhttps://linghammer.com/audio/demo-alphabet-es-w.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -8), reviewAt: day(25), rememberCount: 4, totalReviews: 8 },
    { id: "demo24", front: "X · box\nhttps://linghammer.com/audio/demo-alphabet-en-x.mp3", back: "eks · la caja\nhttps://linghammer.com/audio/demo-alphabet-es-x.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -7), reviewAt: day(120), rememberCount: 5, totalReviews: 12 },
    { id: "demo25", front: "Y · yes\nhttps://linghammer.com/audio/demo-alphabet-en-y.mp3", back: "uai · sí\nhttps://linghammer.com/audio/demo-alphabet-es-y.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -6), reviewAt: day(120), rememberCount: 5, totalReviews: 11 },
    { id: "demo26", front: "Z · zoo\nhttps://linghammer.com/audio/demo-alphabet-en-z.mp3", back: "zi · el zoológico\nhttps://linghammer.com/audio/demo-alphabet-es-z.mp3", tags: ["alfabeto inglés"], createdAt: addDays(t, -5), reviewAt: day(0), rememberCount: 1, totalReviews: 2 },
  ];
})();

const DEMO_DAYS: string[] = Array.from({ length: 6 }, (_, i) => {
  const d = new Date(addDays(Date.now(), -(6 - i)));
  return d.toISOString().split("T")[0];
});

export function CardsProvider({ children, demo = false, userId }: { children: ReactNode; demo?: boolean; userId?: string }) {
  const [cards, setCards] = useState<Card[]>(() => demo ? DEMO_SEED : []);
  const [reviewedDays, setReviewedDays] = useState<string[]>(() => demo ? DEMO_DAYS : []);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [ready, setReady] = useState(demo);
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [trialExpired, setTrialExpired] = useState(false);
  const [cardLimitBlocked, setCardLimitBlocked] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [syncFailed, setSyncFailed] = useState(false);

  const pendingWrite = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardsRef = useRef<Card[]>([]);
  const daysRef = useRef<string[]>([]);
  const deletedRef = useRef<string[]>([]);
  const active = useRef(true);
  const revision = useRef(0);
  const syncing = useRef(false);
  const syncingSince = useRef(0);
  const failSinceRef = useRef<number | null>(null);
  const accountSyncScope = useRef(createAccountSyncScope());
  const lastRevRef = useRef<number | null>(null);

  useEffect(() => { cardsRef.current = cards; }, [cards]);
  useEffect(() => { daysRef.current = reviewedDays; }, [reviewedDays]);
  useEffect(() => { deletedRef.current = deletedIds; }, [deletedIds]);
  useEffect(() => () => {
    active.current = false;
    if (syncTimer.current) {
      clearTimeout(syncTimer.current);
      syncTimer.current = null;
    }
  }, []);

  // Initial load: merge remote + local (skip in demo mode)
  useEffect(() => {
    const syncToken = beginAccountSync(accountSyncScope.current, userId);
    const isCurrent = () => active.current && isCurrentAccountSync(accountSyncScope.current, syncToken);
    active.current = true;
    if (syncTimer.current) {
      clearTimeout(syncTimer.current);
      syncTimer.current = null;
    }
    pendingWrite.current = false;
    revision.current = 0;
    syncing.current = false;
    syncingSince.current = 0;
    failSinceRef.current = null;
    lastRevRef.current = null;
    cardsRef.current = demo ? DEMO_SEED : [];
    daysRef.current = demo ? DEMO_DAYS : [];
    deletedRef.current = [];
    setCards(cardsRef.current);
    setReviewedDays(daysRef.current);
    setDeletedIds([]);
    setPlan(null);
    setTrialExpired(false);
    setCardLimitBlocked(false);
    setReady(demo || !userId);
    const cleanup = () => {
      if (isCurrentAccountSync(accountSyncScope.current, syncToken)) {
        beginAccountSync(accountSyncScope.current, undefined);
        active.current = false;
        if (syncTimer.current) clearTimeout(syncTimer.current);
        syncTimer.current = null;
        pendingWrite.current = false;
      }
    };
    if (demo || !userId) return cleanup;
    flushReviewEventQueue(userId).catch(() => {});
    (async () => {
      const local = loadLocal(userId);
      const remoteFetch = await fetchRemote(userId, null);
      if (!isCurrent()) return;
      if (remoteFetch.blocked) {
        setTrialExpired(true);
        setReady(true);
        return;
      }
      if (remoteFetch.plan) setPlan(remoteFetch.plan);
      if (remoteFetch.failed) setSyncFailed(true);
      else {
        setLastSyncAt(Date.now());
        setSyncFailed(false);
      }
      const remote = remoteFetch.data;

      if (remote) {
        if (remoteFetch.rev != null) lastRevRef.current = remoteFetch.rev;
        const snapshot = mergeSnapshots(local, remote);
        const { cards: merged, reviewedDays: mergedDays, deletedIds: allDeleted } = snapshot;

        setCards(merged);
        setReviewedDays(mergedDays);
        setDeletedIds(allDeleted);
        cardsRef.current = merged;
        daysRef.current = mergedDays;
        deletedRef.current = allDeleted;
        saveLocal(merged, mergedDays, allDeleted, userId);

        // Push back if anything on our side was missing from server
        const needsPush = !sameSnapshots(snapshot, remote);
        if (needsPush) {
          pendingWrite.current = true;
          if (lastRevRef.current != null) {
            try {
              const pushRevision = revision.current;
              const push = await pushRemote(merged, mergedDays, allDeleted, userId, lastRevRef.current);
              if (!isCurrent()) return;
              if (push.ok) {
                // A newer answer may have been entered while this PUT was in flight.
                if (canClearPendingWrite(pushRevision, revision.current)) pendingWrite.current = false;
                if (push.rev != null) lastRevRef.current = push.rev;
              } else if (push.conflict) {
                lastRevRef.current = null;
              }
            } catch (err) {
              if (err instanceof CardLimitError) {
                pendingWrite.current = false;
                setCardLimitBlocked(true);
              } else {
                console.warn("Синхронизация карточек отложена до восстановления соединения");
              }
            }
          }
        }
      } else {
        const { cards: filtered } = mergeSnapshots(local, { cards: [], reviewedDays: [], deletedIds: [] });
        setCards(filtered);
        setReviewedDays(local.reviewedDays);
        setDeletedIds(local.deletedIds);
        cardsRef.current = filtered;
        daysRef.current = local.reviewedDays;
        deletedRef.current = local.deletedIds;
        pendingWrite.current = local.cards.length > 0 || local.deletedIds.length > 0 || local.reviewedDays.length > 0;
      }

      if (isCurrent()) setReady(true);
    })();
    return cleanup;
  }, [demo, userId]);

  // Shared poll function (used by interval + visibilitychange)
  const pollRef = useRef<() => Promise<void>>(async () => {});

  // Background poll every 5s (skip in demo mode)
  useEffect(() => {
    if (demo || !userId || !ready) return;
    const syncToken = { ...accountSyncScope.current };
    const isCurrent = () => active.current && isCurrentAccountSync(accountSyncScope.current, syncToken);
    const poll = async () => {
      if (!isCurrent() || syncTimer.current) return;
      if (syncing.current) {
        // Страж-пёс: зависший poll не должен навсегда блокировать все следующие.
        if (Date.now() - syncingSince.current < SYNC_STUCK_MS) return;
        console.warn("Слот синхронизации завис, освобождаем принудительно");
      }
      syncing.current = true;
      syncingSince.current = Date.now();
      try {
        // 1) сначала получаем состояние сервера (лёгкий опрос по ревизии)
        const remoteFetch = await fetchRemote(userId, lastRevRef.current);
        if (!isCurrent()) return;
        if (remoteFetch.blocked) {
          setTrialExpired(true);
          return;
        }
        if (remoteFetch.plan) setPlan(remoteFetch.plan);
        if (remoteFetch.failed) {
          // Серия сбоев: красный только через SYNC_FAIL_RED_MS непрерывных неудач.
          if (failSinceRef.current == null) failSinceRef.current = Date.now();
          if (Date.now() - failSinceRef.current >= SYNC_FAIL_RED_MS) setSyncFailed(true);
        } else {
          failSinceRef.current = null;
          setLastSyncAt(Date.now());
          setSyncFailed(false);
        }
        if (!remoteFetch.unchanged && remoteFetch.data) {
          const remote = remoteFetch.data;
          if (remoteFetch.rev != null) lastRevRef.current = remoteFetch.rev;
          const snapshot = mergeSnapshots({
            cards: cardsRef.current, reviewedDays: daysRef.current, deletedIds: deletedRef.current,
          }, remote);
          const { cards: merged, reviewedDays: mergedDays, deletedIds: allDeleted } = snapshot;
          if (!sameCards(cardsRef.current, merged)) setCards(merged);
          cardsRef.current = merged;
          daysRef.current = mergedDays;
          deletedRef.current = allDeleted;
          setDeletedIds(allDeleted);
          setReviewedDays(mergedDays);
          saveLocal(merged, mergedDays, allDeleted, userId);
          if (!sameSnapshots(snapshot, remote)) pendingWrite.current = true;
        }
        // 2) затем отправляем свои изменения, если есть
        if (pendingWrite.current && lastRevRef.current != null) {
          const pushRevision = revision.current;
          const push = await pushRemote(cardsRef.current, daysRef.current, deletedRef.current, userId, lastRevRef.current);
          if (!isCurrent()) return;
          if (push.ok) {
            // Keep the dirty flag when a newer local edit happened during the PUT.
            if (canClearPendingWrite(pushRevision, revision.current)) pendingWrite.current = false;
            if (push.rev != null) lastRevRef.current = push.rev;
          } else if (push.conflict) {
            lastRevRef.current = null;
          }
        }
        if (isCurrent()) await flushReviewEventQueue(userId);
      } catch (err) {
        if (err instanceof CardLimitError) {
          pendingWrite.current = false;
          setCardLimitBlocked(true);
        } else {
          console.warn("Синхронизация карточек отложена до восстановления соединения");
        }
      } finally {
        if (isCurrent()) syncing.current = false;
      }
    };

    pollRef.current = poll;
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => { clearInterval(id); pollRef.current = async () => {}; };
  }, [demo, userId, ready]);

  // Sync immediately when browser tab becomes visible or window gains focus (skip in demo mode)
  useEffect(() => {
    if (demo) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        pollRef.current();
      }
    };
    const onFocus = () => {
      pollRef.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
    };
  }, []);

  // Принудительная синхронизация с сервером (кнопка у индикатора статуса на главной).
  const syncNow = useCallback(() => {
    void pollRef.current();
  }, []);

  const scheduleSync = useCallback((c: Card[], d: string[], del: string[]) => {
    cardsRef.current = c;
    daysRef.current = d;
    deletedRef.current = del;
    if (demo) return;
    saveLocal(c, d, del, userId);
    revision.current++;
    pendingWrite.current = true;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      syncTimer.current = null;
      void pollRef.current();
    }, 800);
  }, [demo, userId]);

  // Drafts never enter the synced collection, trial counter or review queue.
  const [draft, setDraft] = useState<Card | null>(null);
  const addBlankCard = useCallback((): Card => {
    const now = Date.now();
    const newCard: Card = {
      id: now.toString(36) + Math.random().toString(36).slice(2, 8),
      front: "",
      back: "",
      tags: [],
      createdAt: now,
      reviewAt: now,
      rememberCount: 0,
      updatedAt: now,
    };
    setDraft(newCard);
    return newCard;
  }, []);

  const saveDraft = useCallback((newCard: Card) => {
    if (!hasContent(newCard)) return;
    setDraft(null);
    setCards(prev => {
      if (prev.some(c => c.id === newCard.id)) return prev;
      const next = [{ ...newCard, updatedAt: Date.now() }, ...prev];
      scheduleSync(next, daysRef.current, deletedRef.current);
      return next;
    });
  }, [scheduleSync]);

  const updateCard = useCallback((id: string, updates: Partial<Card>) => {
    if (draft?.id === id) {
      setDraft(prev => prev?.id === id ? { ...prev, ...updates } : prev);
      return;
    }
    setCards(prev => {
      const next = prev.map(c => c.id === id ? { ...c, ...updates, updatedAt: Math.max(Date.now(), (c.updatedAt ?? 0) + 1) } : c);
      scheduleSync(next, daysRef.current, deletedRef.current);
      return next;
    });
  }, [scheduleSync, draft]);

  const deleteCard = useCallback((id: string) => {
    setCardLimitBlocked(false);
    setCards(prev => {
      const next = prev.filter(c => c.id !== id);
      const newDeleted = mergeDeletedIds(deletedRef.current, [id]);
      setDeletedIds(newDeleted);
      scheduleSync(next, daysRef.current, newDeleted);
      return next;
    });
  }, [scheduleSync]);

  const deleteManyCards = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const deleteSet = new Set(ids);
    const newDeleted = mergeDeletedIds(deletedRef.current, ids);
    setCardLimitBlocked(false);
    setDeletedIds(newDeleted);
    setCards(prev => {
      const next = prev.filter(c => !deleteSet.has(c.id));
      scheduleSync(next, daysRef.current, newDeleted);
      return next;
    });
  }, [scheduleSync]);

  const recordReviewDay = useCallback(() => {
    const today = new Date().toISOString().split("T")[0];
    setReviewedDays(prev => {
      if (prev.includes(today)) return prev;
      const next = [...prev, today];
      scheduleSync(cardsRef.current, next, deletedRef.current);
      return next;
    });
  }, [scheduleSync]);

  const recordReview = useCallback((id: string, patch: Partial<Card>) => {
    const today = new Date().toISOString().split("T")[0];
    setCards(prev => {
      const previousCard = prev.find(c => c.id === id);
       const nextCard = previousCard ? { ...previousCard, ...patch, updatedAt: Math.max(Date.now(), (previousCard.updatedAt ?? 0) + 1) } : undefined;
      const next = prev.map(c => c.id === id ? nextCard! : c);
      if (previousCard && nextCard && nextCard.lastReviewResult) {
        const createdAt = Date.now();
        const event: ReviewEvent = {
          id: `${createdAt.toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
          cardId: id,
          result: nextCard.lastReviewResult,
          device: "web",
          before: scheduleSnapshot(previousCard),
          after: scheduleSnapshot(nextCard),
          clientCreatedAt: createdAt,
        };
        if (!demo) logReviewEvent(event, userId);
      }
      setReviewedDays(prevDays => {
        const newDays = prevDays.includes(today) ? prevDays : [...prevDays, today];
        scheduleSync(next, newDays, deletedRef.current);
        return newDays;
      });
      return next;
    });
  }, [scheduleSync, userId, demo]);

  const cardKey = (c: Card) =>
    c.front.trim().toLowerCase() + "|||" + c.back.trim().toLowerCase();

  const importCards = useCallback((incoming: Card[]): { added: number; merged: number } => {
    const prev = cardsRef.current;
    const existingMap = new Map(prev.map(c => [cardKey(c), c]));

    let added = 0;
    const toAdd: Card[] = [];
    const updates = new Map<string, Partial<Card>>();

    for (const inCard of incoming) {
      const k = cardKey(inCard);
      const existing = existingMap.get(k);

      if (existing) {
        const mergedTags = [...new Set([...existing.tags, ...inCard.tags])];
        if (mergedTags.length > existing.tags.length) {
          updates.set(existing.id, { tags: mergedTags });
          // Later rows must merge into the accumulated tags, not the first row.
          existingMap.set(k, { ...existing, tags: mergedTags });
        }
      } else {
        toAdd.push(inCard);
        existingMap.set(k, inCard);
        added++;
      }
    }

    setCards(prev => {
      const applyTags = (c: Card): Card => updates.has(c.id)
        ? { ...c, ...updates.get(c.id), updatedAt: Math.max(Date.now(), (c.updatedAt ?? 0) + 1) }
        : c;
      const next = [
        ...toAdd.map(applyTags),
        ...prev.map(applyTags),
      ];
      scheduleSync(next, daysRef.current, deletedRef.current);
      return next;
    });

    // Count distinct cards whose tags changed, not duplicate spreadsheet rows.
    return { added, merged: updates.size };
  }, [scheduleSync]);

  const deduplicateCards = useCallback((): number => {
    const prev = cardsRef.current;
    const seen = new Map<string, Card>();
    const toDelete: string[] = [];

    for (const card of prev) {
      const k = cardKey(card);
      const existing = seen.get(k);

      if (!existing) {
        seen.set(k, card);
      } else {
        const keepExisting =
          existing.tags.length > card.tags.length ||
          (existing.tags.length === card.tags.length &&
            (existing.totalReviews ?? 0) >= (card.totalReviews ?? 0));

        if (keepExisting) {
          toDelete.push(card.id);
        } else {
          toDelete.push(existing.id);
          seen.set(k, card);
        }
      }
    }

    if (toDelete.length > 0) {
      const deleteSet = new Set(toDelete);
      const newDeleted = mergeDeletedIds(deletedRef.current, toDelete);
      setDeletedIds(newDeleted);
      setCards(() => {
        const next = prev.filter(c => !deleteSet.has(c.id));
        scheduleSync(next, daysRef.current, newDeleted);
        return next;
      });
    }

    return toDelete.length;
  }, [scheduleSync]);

  return (
    <CardsContext.Provider value={{ cards, reviewedDays, ready, draft, saveDraft, addBlankCard, updateCard, deleteCard, deleteManyCards, recordReview, recordReviewDay, importCards, deduplicateCards, plan, trialExpired, cardLimitBlocked, lastSyncAt, syncFailed, syncNow }}>
      {children}
    </CardsContext.Provider>
  );
}

export function useCards() {
  const ctx = useContext(CardsContext);
  if (!ctx) throw new Error("useCards must be used within CardsProvider");
  return ctx;
}
