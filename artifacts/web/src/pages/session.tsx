import { useState, useRef, useMemo, useCallback, useEffect, type ReactNode, type ClipboardEvent } from "react";
import { useLocation, useSearch } from "wouter";
import { useCards } from "@/contexts/CardsContext";
import { useT } from "@/lib/i18n";
import {
  applyRemember, applyForget, applyManual, addDays,
  scheduleLabel, startOfDay, startOfTomorrow, formatShort, formatCreated,
} from "@/lib/srs";
import type { Card } from "@/lib/srs";
import { hasContent } from "../lib/cardContent";
import { matchesCardSearch } from "@/lib/cardSearch";
import { Layout } from "@/components/layout";
import { extractAudioUrls, LinkifiedText, stripAudioUrls } from "@/components/LinkifiedText";
import { AudioRecorder } from "@/components/AudioRecorder";
import { getPresets, type Preset } from "@/lib/presets";
import { useMirror, setMirror } from "@/lib/mirror";

async function uploadAudioFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/audio", { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed");
  const { url } = await res.json() as { url: string };
  return url;
}

function removeAudioUrl(text: string, url: string): string {
  const esc = url.replace(/[.*+?^${}()|[\\]\]/g, "\\$&");
  return text.replace(new RegExp(`\\s*${esc}\\s*`, "g"), " ").trim();
}

function insertAudioUrl(current: string, url: string, name: string, selStart: number, selEnd: number): string {
  const inserted = name ? `${name} ${url}` : url;
  const before = current.slice(0, selStart);
  const after = current.slice(selEnd);
  const prefix = before.length > 0 && !/[\n ]$/.test(before) ? " " : "";
  const suffix = after.length > 0 && !/^[\n ]/.test(after) ? " " : "";
  return (before + prefix + inserted + suffix + after).slice(0, 3000);
}

function updateTextPreservingAudio(current: string, nextText: string): string {
  const audioUrls = extractAudioUrls(current);
  const text = nextText.slice(0, 3000);
  if (audioUrls.length === 0) return text;
  return [text, ...audioUrls].filter(Boolean).join("\n").slice(0, 3000);
}

function handleAudioPaste(
  e: ClipboardEvent<HTMLTextAreaElement>,
  current: string,
  onUpdate: (val: string) => void,
) {
  const files = Array.from(e.clipboardData.files);
  const audioFile = files.find(f =>
    f.type.startsWith("audio/") || /\.(mp3|ogg|wav|m4a|aac)$/i.test(f.name),
  );
  if (audioFile) {
    e.preventDefault();
    const ta = e.currentTarget;
    const s = ta.selectionStart ?? current.length;
    const end = ta.selectionEnd ?? current.length;
    uploadAudioFile(audioFile).then(url => {
      onUpdate(insertAudioUrl(current, url, "", s, end));
    }).catch(() => {});
    return;
  }

  const html = e.clipboardData.getData("text/html");
  if (!html) return;
  const match = html.match(
    /<a[^>]+href=["']([^"']*\.(?:mp3|ogg|wav|m4a)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/i,
  );
  if (!match) return;
  const url = match[1].trim();
  const linkText = match[2].replace(/<[^>]+>/g, "").trim();
  if (!url) return;
  e.preventDefault();
  const ta = e.currentTarget;
  const s = ta.selectionStart ?? 0;
  const end = ta.selectionEnd ?? 0;
  const inserted = linkText ? (linkText + " " + url) : url;
  const next = (current.slice(0, s) + inserted + current.slice(end)).slice(0, 3000);
  onUpdate(next);
}
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Check, Clock, RotateCw, RotateCcw, ChevronLeft,
  Trash2, Tag, Film, CheckCircle, Paperclip,
} from "lucide-react";

function addMonths(ms: number, m: number) {
  const d = new Date(ms); d.setMonth(d.getMonth() + m); return d.getTime();
}

export default function Session() {
  const { t } = useT();
  const { cards, ready, draft, saveDraft, plan, updateCard, deleteCard, recordReview, addBlankCard } = useCards();
  const [, navigate] = useLocation();

  const search = useSearch();
  const params = useMemo(() => {
    const sp = new URLSearchParams(search);
    return { deck: sp.get("deck") ?? "", q: sp.get("q") ?? "", id: sp.get("id") ?? "", run: sp.get("run") ?? "" };
  }, [search]);

  const now = Date.now();
  const sToday = startOfDay(now);
  const sTomorrow = startOfTomorrow(now);

  // Snapshot the session IDs once at session start — do NOT recompute as cards
  // update during review (polling changes reviewAt → cards fall out of the deck
  // filter → the array shrinks → index skips cards or ends the session early).
  const paramKey = JSON.stringify([params.deck, params.q, params.id, params.run]);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const sessionKeyRef = useRef("");

  useEffect(() => {
    // Already initialised for this session → don't reinitialise
    if (sessionKeyRef.current === paramKey && sessionIds.length > 0) return;
    // For regular decks wait until the first sync has merged fresh server data
    // (ready=false means cards came from the offline cache and can be stale:
    // the frozen queue would keep already-reviewed cards and miss cards
    // added from another device).
    if (!(params.deck === "new" && params.id) && (!ready || cards.length === 0)) return;

    sessionKeyRef.current = paramKey;
    rememberedRef.current = new Set();
    requeuedRef.current = new Set();

    let ids: string[];
    if (params.deck === "today") {
      ids = cards
        .filter(c => c.reviewAt >= sToday && c.reviewAt < sTomorrow)
        .sort((a, b) => a.reviewAt - b.reviewAt)
        .map(c => c.id);
    } else if (params.deck === "overdue") {
      ids = cards
        .filter(c => c.reviewAt < sToday)
        .sort((a, b) => a.reviewAt - b.reviewAt)
        .map(c => c.id);
    } else if (params.deck === "search") {
      const q = params.q.trim();
      ids = q
        ? cards
            .filter(c => matchesCardSearch(c, q))
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(c => c.id)
        : [];
    } else if (params.deck === "custom") {
      try {
        const stored = sessionStorage.getItem("uchebnoe_custom_deck_ids");
        const parsed: string[] = stored ? JSON.parse(stored) : [];
        const validSet = new Set(cards.map(c => c.id));
        ids = parsed.filter(id => validSet.has(id));
      } catch {
        ids = [];
      }
    } else if (params.deck === "new" && params.id) {
      ids = [params.id];
    } else {
      ids = [...cards].sort((a, b) => b.createdAt - a.createdAt).map(c => c.id);
    }

    setSessionIds(ids);
    setIndex(0);
    setDone(false);
    setFlipped(false);
    setManualMode(false);
    setSessionStats({ forget: 0, remember: 0, manual: 0, viewed: 0 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey, cards]);

  const deckLabel: Record<string, string> = {
    today: t("deck.today"),
    overdue: t("deck.overdue"),
    search: params.q ? `«${params.q}»` : t("deck.search"),
    custom: t("cdeck.title"),
    new: t("review.new_card"),
    all: t("deck.all"),
  };
  const label = deckLabel[params.deck] ?? t("deck.all");
  // This is the live deck size, not the frozen session's original size.
  const liveDeckCount = params.deck === "overdue"
    ? cards.filter(c => c.reviewAt < sToday).length
    : params.deck === "today"
      ? cards.filter(c => c.reviewAt >= sToday && c.reviewAt < sTomorrow).length
      : null;
  const isNewFlow = params.deck === "new";
  const isBrowseMode = params.deck === "search" || params.deck === "custom";

  // Режим «зеркало»: карточки показываются наизнанку, решение не меняет расписание.
  const mirror = useMirror();
  const mirrorUsedRef = useRef(false);
  // «Помню» учитывается один раз за сессию; «Не помню» возвращает карточку в конец сессии (тоже один раз).
  const rememberedRef = useRef<Set<string>>(new Set());
  const requeuedRef = useRef<Set<string>>(new Set());
  const [blockedToast, setBlockedToast] = useState(false);
  const blockedTimerRef = useRef<number | null>(null);
  const [repeatToast, setRepeatToast] = useState(false);
  const repeatTimerRef = useRef<number | null>(null);
  const showRepeatToast = useCallback(() => {
    setBlockedToast(false);
    if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
    setRepeatToast(true);
    if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
    repeatTimerRef.current = window.setTimeout(() => setRepeatToast(false), 3000);
  }, []);
  const showBlocked = useCallback(() => {
    setRepeatToast(false);
    if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
    setBlockedToast(true);
    if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
    blockedTimerRef.current = window.setTimeout(() => setBlockedToast(false), 3000);
  }, []);

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [done, setDone] = useState(false);
  const [sessionStats, setSessionStats] = useState({ forget: 0, remember: 0, manual: 0, viewed: 0 });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cardId = sessionIds[index];
  // Clearing the last side while retyping must not sync a blank card.
  const [cleared, setCleared] = useState<string | null>(null);
  const saved = isNewFlow ? (draft?.id === cardId ? draft : undefined) : cards.find(c => c.id === cardId);
  const card = saved && !isNewFlow && cleared === saved.id ? { ...saved, front: "", back: "" } : saved;
  useEffect(() => { setCleared(null); }, [cardId, paramKey]);
  const editCard = (id: string, patch: Partial<Card>) => {
    if (card?.id !== id) return;
    if (!isNewFlow && (patch.front !== undefined || patch.back !== undefined)) {
      const next = { ...card, ...patch };
      if (!hasContent(next)) {
        setCleared(id);
        return;
      }
      if (cleared === id) patch = { ...patch, front: next.front, back: next.back };
      setCleared(null);
    }
    updateCard(id, patch);
  };
  const [validation, setValidation] = useState("");
  useEffect(() => { setValidation(""); }, [cardId, card?.front, card?.back]);
  const valid = useCallback(() => {
    if (!card || !hasContent(card)) {
      setValidation(t("card.blank"));
      return false;
    }
    if (isNewFlow && plan?.cardLimit != null && cards.length >= plan.cardLimit) {
      setValidation(t("plan.card_limit").replace("{n}", String(plan.cardLimit)));
      return false;
    }
    return true;
  }, [card, cards.length, plan, isNewFlow, t]);
  const isLast = index + 1 >= sessionIds.length;

  // Reset flip state when card changes (review mode)
  useEffect(() => {
    if (!isNewFlow) {
      setFlipped(false);
      setManualMode(false);
    }
    setConfirmDelete(false);
  }, [index, isNewFlow]);


  const goNext = useCallback(() => {
    if (isLast) {
      setDone(true);
    } else {
      setIndex(i => i + 1);
    }
  }, [isLast]);

  const goPrev = useCallback(() => {
    setIndex(i => Math.max(0, i - 1));
  }, []);

  const handleRemember = useCallback(() => {
    if (!card) return;
    if (rememberedRef.current.has(card.id)) {
      // Повторное «Помню» в той же сессии прогресс не меняет.
      showRepeatToast();
      return;
    }
    rememberedRef.current.add(card.id);
    if (mirror) mirrorUsedRef.current = true;
    if (!isBrowseMode && !mirror) {
      const patch = applyRemember(card);
      recordReview(card.id, patch);
    }
    setSessionStats(s => ({ ...s, remember: s.remember + 1 }));
    goNext();
  }, [card, isBrowseMode, mirror, recordReview, goNext, showRepeatToast]);

  const handleForget = useCallback(() => {
    if (!card) return;
    if (mirror) mirrorUsedRef.current = true;
    if (!isBrowseMode && !mirror) {
      const patch = applyForget(card);
      recordReview(card.id, patch);
      // «Не помню»: карточка переносится в конец этой же сессии и показывается в конце (один раз за сессию).
      if (!isNewFlow && !requeuedRef.current.has(card.id)) {
        requeuedRef.current.add(card.id);
        setSessionIds(prev => [...prev, card.id]);
        setSessionStats(s => ({ ...s, forget: s.forget + 1 }));
        setIndex(i => i + 1);
        return;
      }
    }
    setSessionStats(s => ({ ...s, forget: s.forget + 1 }));
    goNext();
  }, [card, isBrowseMode, mirror, isNewFlow, recordReview, goNext]);

  const handleViewed = useCallback(() => {
    if (mirror) mirrorUsedRef.current = true;
    setSessionStats(s => ({ ...s, viewed: s.viewed + 1 }));
    goNext();
  }, [mirror, goNext]);

  const handleManualSave = useCallback(() => {
    if (!card) return;
    if (mirror) mirrorUsedRef.current = true;
    if (!valid()) return;
    if (isNewFlow) {
      saveDraft(card);
      if (plan?.cardLimit != null && cards.length + 1 >= plan.cardLimit) {
        navigate("/");
      } else {
        const next = addBlankCard();
        navigate(`/session?deck=new&id=${next.id}`, { replace: true });
      }
      return;
    }
    const patch = applyManual(card);
    recordReview(card.id, patch);
    setSessionStats(s => ({ ...s, manual: s.manual + 1 }));
    goNext();
  }, [card, mirror, recordReview, isNewFlow, addBlankCard, navigate, goNext, valid, saveDraft, cards.length, plan]);

  const handleDelete = useCallback(() => {
    if (!card) return;
    const deletedId = card.id;
    deleteCard(deletedId);

    // Remove from the frozen snapshot so the session doesn't hit an undefined card
    setSessionIds(prev => {
      const next = prev.filter(id => id !== deletedId);
      if (next.length === 0) {
        setDone(true);
      } else if (index >= next.length) {
        // Was at the last card — step back
        setIndex(next.length - 1);
      }
      // Otherwise index stays the same: the card after deleted one slides into position
      return next;
    });

    setConfirmDelete(false);
  }, [card, deleteCard, index]);

  // Safety net: if a card disappeared from the data mid-session (e.g. synced deletion
  // from another device), remove it from the snapshot and advance rather than ending.
  useEffect(() => {
    if (params.deck === "new" || done || sessionIds.length === 0) return;
    const currentId = sessionIds[index];
    if (!currentId) return;
    const exists = cards.some(c => c.id === currentId);
    if (!exists) {
      setSessionIds(prev => {
        const next = prev.filter(id => id !== currentId);
        if (next.length === 0) setDone(true);
        else setIndex(i => Math.min(i, next.length - 1));
        return next;
      });
    }
  }, [cards, done, sessionIds, index, params.deck]);

  // В «зеркале» создание карточек недоступно.
  if (isNewFlow && mirror) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16 gap-6">
          <div className="w-16 h-16 rounded-full bg-amber-500/15 flex items-center justify-center">
            <X size={32} className="text-amber-500" />
          </div>
          <p className="text-base font-semibold text-foreground max-w-sm leading-relaxed">{t("mirror.readonly_hint")}</p>
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
            data-testid="btn-back-home"
          >
            <ChevronLeft size={16} />
            {t("review.back_home")}
          </button>
        </div>
      </Layout>
    );
  }

  if (done || !card) {
    const reviewed = sessionStats.forget + sessionStats.remember + sessionStats.manual;
    const browseTotal = sessionStats.forget + sessionStats.remember + sessionStats.manual + sessionStats.viewed;
    const summaryBrowse = isBrowseMode || mirror || mirrorUsedRef.current;
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16 gap-6">
          <div className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center">
            <CheckCircle size={32} className="text-primary" />
          </div>
          {summaryBrowse ? (
            <div>
              <h2 className="text-2xl font-bold text-foreground">{t("review.done")}</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {t("review.browse_done_sub")} {label}
              </p>
            </div>
          ) : (
            <div>
              <h2 className="text-2xl font-bold text-foreground">{t("review.done")}</h2>
              <p className="text-muted-foreground mt-1 text-sm">{t("review.done_sub")}</p>
            </div>
          )}
          {summaryBrowse ? (
            browseTotal > 0 && (
              <div className="rounded-2xl border border-border bg-card p-6 w-full max-w-xs space-y-2.5 shadow-sm">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">{t("review.session_stats")}</p>
                <SummaryRow label={t("review.forgot")} value={sessionStats.forget} color="var(--destructive)" />
                <SummaryRow label={t("review.remember")} value={sessionStats.remember} color="var(--primary)" />
                <SummaryRow label={t("review.manual")} value={sessionStats.manual} color="var(--muted-foreground)" />
                <SummaryRow label={t("review.viewed")} value={sessionStats.viewed} color="var(--muted-foreground)" />
              </div>
            )
          ) : (
            reviewed > 0 && (
              <div className="rounded-2xl border border-border bg-card p-6 w-full max-w-xs space-y-2.5 shadow-sm">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">{t("review.session_stats")}</p>
                <SummaryRow label={t("review.forgot")} value={sessionStats.forget} color="var(--destructive)" />
                <SummaryRow label={t("review.remember")} value={sessionStats.remember} color="var(--primary)" />
                <SummaryRow label={t("review.manual")} value={sessionStats.manual} color="var(--muted-foreground)" />
              </div>
            )
          )}
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
            data-testid="btn-back-home"
          >
            <ChevronLeft size={16} />
            {t("review.back_home")}
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background shrink-0">
          <button
            onClick={() => navigate("/")}
            className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:opacity-80 transition-opacity"
            aria-label={t("review.back_home")} data-testid="btn-back"
          >
            <ChevronLeft size={20} className="text-foreground" />
          </button>
          <div className="flex-1 text-center">
            <p className="font-semibold text-sm text-foreground" style={{ letterSpacing: "-0.01em" }}>
              {label}{liveDeckCount !== null && <> · <span data-testid="live-deck-count">{liveDeckCount}</span></>}
            </p>
            <p className="text-xs text-muted-foreground">{t("review.session_progress")}: {index + 1} / {sessionIds.length}</p>
            <button
              disabled={isNewFlow} onClick={() => setMirror(!mirror)}
              className={mirror
                ? "mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-primary/15 border-primary/40 text-primary"
                : "mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-muted border-border text-muted-foreground hover:text-foreground transition-colors"}
              data-testid="session-mode-badge"
              title={mirror ? t("mirror.badge_hint") : t("settings.mode")}
            >
              {mirror ? t("settings.mode_mirror") : t("settings.mode_normal")}
            </button>
          </div>
          {isNewFlow ? (
            <button
              onClick={() => { if (valid()) { saveDraft(card); navigate("/"); } }}
              className="px-3 py-1.5 rounded-xl bg-muted text-sm font-medium text-muted-foreground hover:text-foreground hover:opacity-80 transition-opacity"
              data-testid="btn-done-creating"
            >
              {t("btn.done")}
            </button>
          ) : confirmDelete ? (
            <div className="flex items-center gap-2">
              <button onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 rounded-lg bg-muted text-sm text-muted-foreground hover:opacity-80">
                {t("btn.cancel")}
              </button>
              <button onClick={handleDelete} className="px-3 py-1.5 rounded-lg bg-destructive text-destructive-foreground text-sm font-medium hover:opacity-80">
                {t("btn.delete")}
              </button>
            </div>
          ) : mirror ? (
            <div className="w-9 h-9" />
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:opacity-80 transition-opacity"
              aria-label={t("btn.delete")} data-testid="btn-delete"
            >
              <Trash2 size={16} className="text-destructive" />
            </button>
          )}
        </div>

        {(validation || cleared === card.id) && <p role="alert" className="text-center p-2 text-destructive">{validation || t("card.blank")}</p>}
        {/* Progress bar */}
        <div className="h-0.5 bg-muted shrink-0">
          <div
            className="h-0.5 bg-primary transition-all duration-300"
            style={{ width: `${(index / sessionIds.length) * 100}%` }}
          />
        </div>

        {/* Card area */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          {!flipped ? (
            <FrontCard card={card} isNew={isNewFlow} mirror={mirror} onBlocked={showBlocked} onFlip={() => { setFlipped(true); if (isNewFlow) setManualMode(true); }} onUpdate={editCard} />
          ) : (
            <BackCard key={card.id}
              card={card}
              isNew={isNewFlow}
              mirror={mirror}
              manualMode={manualMode}
              onBlocked={showBlocked}
              onFlipBack={() => setFlipped(false)}
              onUpdate={editCard}
            />
          )}
        </div>

        {/* Footer / SRS buttons */}
        <div className="shrink-0 px-4 pb-5 pt-3 border-t border-border bg-background">
          {isNewFlow && !flipped ? (
            <button
              onClick={() => { setFlipped(true); setManualMode(true); }}
              className="w-full h-13 rounded-2xl bg-primary text-primary-foreground font-semibold text-base flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity"
              style={{ height: "52px" }}
              data-testid="btn-next-answer"
            >
              {t("review.next_answer")}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          ) : manualMode ? (
            <button
              onClick={handleManualSave}
              className="w-full h-13 rounded-2xl bg-primary text-primary-foreground font-semibold text-base flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity"
              style={{ height: "52px" }}
              data-testid="btn-save-manual"
            >
              <Check size={18} />
              {isNewFlow
                ? t("review.save_create")
                : isLast ? t("review.save_finish") : t("review.save_continue")}
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <SrsBtn
                  label={t("review.forgot")}
                  color="#dc2626"
                  bgAlpha="14"
                  borderAlpha="44"
                  icon={<X size={15} />}
                  onClick={() => { if (valid()) handleForget(); }}
                  testId="btn-forgot"
                />
                <SrsBtn
                  label={t("review.remember")}
                  sub={mirror ? undefined : scheduleLabel(card.rememberCount ?? 0, t)}
                  color="hsl(var(--primary))"
                  bgAlpha="18"
                  borderAlpha="55"
                  icon={<Check size={15} />}
                  flex="1.4"
                  onClick={() => { if (valid()) handleRemember(); }}
                  testId="btn-remember"
                />
                <SrsBtn
                  label={t("review.manual")}
                  color="hsl(var(--muted-foreground))"
                  bgAlpha="00"
                  borderAlpha="00"
                  icon={<Clock size={15} />}
                  onClick={() => { if (!flipped) setFlipped(true); setManualMode(true); }}
                  testId="btn-manual"
                  muted
                />
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={goPrev}
                  disabled={index === 0}
                  className="py-1.5 px-2 text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-default flex items-center gap-1"
                  title={t("review.prev")}
                  data-testid="btn-prev"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <button
                  onClick={isBrowseMode || mirror ? handleViewed : goNext}
                  className="flex-1 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1.5"
                  data-testid="btn-skip"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 8 16 12 12 16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                  {isLast ? t("review.viewed_finish") : t("review.viewed_next")}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mirror: подсказка при попытке редактирования */}
        {blockedToast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm text-center shadow-lg max-w-[90vw]"
            data-testid="mirror-blocked-toast"
          >
            {t("mirror.readonly_hint")}
          </div>
        )}
        {/* Повторное «Помню» в той же сессии прогресс не меняет */}
        {repeatToast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl border border-primary/30 bg-primary/10 text-primary text-sm text-center shadow-lg max-w-[90vw]"
            data-testid="remember-repeat-toast"
          >
            {t("review.remember_repeat_hint")}
          </div>
        )}
      </div>
    </Layout>
  );
}

function FrontCard({ card, isNew, mirror, onBlocked, onFlip, onUpdate }: {
  card: Card; isNew: boolean; mirror: boolean; onBlocked: () => void; onFlip: () => void; onUpdate: (id: string, p: Partial<Card>) => void;
}) {
  const { t, lang } = useT();
  const [editing, setEditing] = useState(true);
  const audioUrls = extractAudioUrls(card.front);
  const mirrorText = mirror ? card.back : card.front;

  useEffect(() => { setEditing(true); }, [card.id]);

  return (
    <div className="rounded-3xl border border-border bg-card p-5 min-h-72 flex flex-col gap-4 shadow-sm">
      {/* top pill */}
      <div className="flex justify-center">
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground">
          <Clock size={11} />
          {formatCreated(card.createdAt, lang)}
        </span>
      </div>

      {/* Front text */}
      <div className="flex-1 flex flex-col items-center justify-center py-6 gap-1">
        {mirror ? (
          <div
            onClick={onBlocked}
            className="w-full text-center text-2xl font-semibold text-foreground leading-snug cursor-pointer min-h-[4.5rem] flex items-center justify-center whitespace-pre-wrap break-words"
            style={{ letterSpacing: "-0.02em" }}
            data-testid="input-front"
          >
            {mirrorText ? (
              <LinkifiedText text={mirrorText} />
            ) : (
              <span className="text-muted-foreground/50 font-normal text-xl italic">
                {t("card.tap_front")}
              </span>
            )}
          </div>
        ) : editing ? (
          <>
            <textarea
              value={stripAudioUrls(card.front)}
              onChange={e => onUpdate(card.id, { front: updateTextPreservingAudio(card.front, e.target.value) })}
              onPaste={e => handleAudioPaste(e, card.front, v => onUpdate(card.id, { front: v }))}
              placeholder={t("card.enter_front")}
              className="w-full text-center text-2xl font-semibold text-foreground bg-transparent resize-none outline-none placeholder:text-muted-foreground/50 leading-snug"
              rows={3}
              maxLength={3000}
              autoFocus
              style={{ letterSpacing: "-0.02em" }}
              data-testid="input-front"
            />
            <div className="flex items-center justify-between w-full px-1">
              <AudioRecorder onRecorded={url => onUpdate(card.id, { front: insertAudioUrl(card.front, url, "", card.front.length, card.front.length) })} />
              <p className="text-[10px] text-muted-foreground/50">{stripAudioUrls(card.front).length}/3000</p>
            </div>
            {audioUrls.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                <LinkifiedText
                  text={audioUrls.join(" ")}
                  onDeleteUrl={url => onUpdate(card.id, { front: removeAudioUrl(card.front, url) })}
                />
              </div>
            )}
          </>
        ) : (
          <div
            onClick={() => setEditing(true)}
            className="w-full text-center text-2xl font-semibold text-foreground leading-snug cursor-text min-h-[4.5rem] flex items-center justify-center whitespace-pre-wrap break-words"
            style={{ letterSpacing: "-0.02em" }}
            data-testid="input-front"
          >
            {card.front ? (
              <LinkifiedText text={card.front} onDeleteUrl={url => onUpdate(card.id, { front: removeAudioUrl(card.front, url) })} />
            ) : (
              <span className="text-muted-foreground/50 font-normal text-xl italic">
                {isNew ? t("card.enter_front") : t("card.tap_front")}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tags */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-0.5">{t("review.tags_label")}</p>
        <TagsEditor card={card} onUpdate={onUpdate} readOnly={mirror} onBlocked={onBlocked} />
      </div>

      {/* Scenario */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-0.5">{t("review.scenario_label")}</p>
        <ScenarioEditor card={card} onUpdate={onUpdate} readOnly={mirror} onBlocked={onBlocked} />
      </div>

      {/* Flip button */}
      <button
        onClick={onFlip}
        className="w-full h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center gap-2 font-semibold text-sm hover:opacity-90 transition-opacity"
        data-testid="btn-show-answer"
      >
        <RotateCw size={16} />
        {t("review.show_answer")}
      </button>
    </div>
  );
}

function BackCard({ card, isNew, mirror, manualMode, onBlocked, onFlipBack, onUpdate }: {
  card: Card; isNew: boolean; mirror: boolean; manualMode: boolean;
  onBlocked: () => void; onFlipBack: () => void; onUpdate: (id: string, p: Partial<Card>) => void;
}) {
  const { t, lang } = useT();
  const [editingBack, setEditingBack] = useState(true);
  const audioUrls = extractAudioUrls(card.back);
  const mirrorText = mirror ? card.front : card.back;
  const [reviewAt, setReviewAt] = useState(() => Math.max(card.reviewAt, Date.now()));
  const latestBack = useRef(card.back);
  latestBack.current = card.back;
  const [audioError, setAudioError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    setAudioError(false);
    if (!file.type.startsWith("audio/") && !/\.(mp3|ogg|wav|m4a|aac)$/i.test(file.name)) {
      setAudioError(true);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadAudioFile(file);
      const text = latestBack.current;
      if (!url || text.length + url.length + 1 > 3000) throw new Error("Audio link does not fit");
      onUpdate(card.id, { back: insertAudioUrl(text, url, "", text.length, text.length) });
    } catch { setAudioError(true); } finally {
      setUploading(false);
    }
  };

  useEffect(() => { setAudioError(false); setEditingBack(true); }, [card.id]);

  useEffect(() => {
    setReviewAt(Math.max(card.reviewAt, Date.now()));
  }, [card.id, card.reviewAt]);

  const applyPreset = (p: Preset) => {
    let next = Date.now();
    if (p.days) next = addDays(next, p.days);
    if (p.months) next = addMonths(next, p.months);
    const d = new Date(next); d.setHours(0, 0, 0, 0);
    setReviewAt(d.getTime());
    onUpdate(card.id, { reviewAt: d.getTime() });
  };

  const [daysInput, setDaysInput] = useState("");

  const applyDays = () => {
    const n = parseInt(daysInput, 10);
    if (!isNaN(n) && n > 0) {
      const d = new Date(addDays(Date.now(), n));
      d.setHours(0, 0, 0, 0);
      const ms = d.getTime();
      setReviewAt(ms);
      onUpdate(card.id, { reviewAt: ms });
      setDaysInput("");
    }
  };

  return (
    <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Back header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted text-xs text-foreground">
            <Check size={11} className="text-primary" />
            {t("review.back_label")}
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground">
            <Clock size={11} />
            {formatCreated(card.createdAt, lang)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!mirror && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.ogg,.wav,.m4a,.aac"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); e.target.value = ""; }}
              />
              <AudioRecorder onRecorded={url => onUpdate(card.id, { back: insertAudioUrl(card.back, url, "", card.back.length, card.back.length) })} />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                title={t("review.attach_audio")}
                className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:opacity-80 transition-opacity disabled:opacity-40"
              >
                {uploading
                  ? <div className="w-3.5 h-3.5 border-2 border-muted-foreground/40 border-t-foreground rounded-full animate-spin" />
                  : <Paperclip size={14} className="text-foreground" />}
              </button>
            </>
          )}
          {audioError && <span role="alert" className="text-xs text-destructive">{t("audio.failed")}</span>}
          <button
            onClick={onFlipBack}
            className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:opacity-80 transition-opacity"
            aria-label={t("card.enter_front")} data-testid="btn-flip-back"
          >
            <RotateCcw size={14} className="text-foreground" />
          </button>
        </div>
      </div>

      {/* Back text */}
      <div className="px-5 py-4 flex flex-col items-center justify-center min-h-24 gap-1">
        {mirror ? (
          <div
            onClick={onBlocked}
            className="w-full text-center text-lg font-medium text-foreground leading-snug cursor-pointer min-h-[4rem] flex items-center justify-center whitespace-pre-wrap break-words px-5"
            data-testid="input-back"
          >
            {mirrorText ? (
              <LinkifiedText text={mirrorText} />
            ) : (
              <span className="text-muted-foreground/50 font-normal italic">
                {t("card.tap_back")}
              </span>
            )}
          </div>
        ) : editingBack ? (
          <>
            <textarea
              value={stripAudioUrls(card.back)}
              onChange={e => onUpdate(card.id, { back: updateTextPreservingAudio(card.back, e.target.value) })}
              onPaste={e => handleAudioPaste(e, card.back, v => onUpdate(card.id, { back: v }))}
              placeholder={t("card.enter_back")}
              className="w-full text-center text-lg font-medium text-foreground bg-transparent resize-none outline-none placeholder:text-muted-foreground/50 leading-snug"
              rows={3}
              maxLength={3000}
              autoFocus
              data-testid="input-back"
            />
            <p className="text-[10px] text-muted-foreground/50 self-end pr-5">{stripAudioUrls(card.back).length}/3000</p>
            {audioUrls.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                <LinkifiedText
                  text={audioUrls.join(" ")}
                  onDeleteUrl={url => onUpdate(card.id, { back: removeAudioUrl(card.back, url) })}
                />
              </div>
            )}
          </>
        ) : (
          <div
            onClick={() => setEditingBack(true)}
            className="w-full text-center text-lg font-medium text-foreground leading-snug cursor-text min-h-[4rem] flex items-center justify-center whitespace-pre-wrap break-words px-5"
            data-testid="input-back"
          >
            {card.back ? (
              <LinkifiedText text={card.back} onDeleteUrl={url => onUpdate(card.id, { back: removeAudioUrl(card.back, url) })} />
            ) : (
              <span className="text-muted-foreground/50 font-normal italic">
                {isNew ? t("card.enter_back") : t("card.tap_back")}
              </span>
            )}
          </div>
        )}
      </div>

      {manualMode && (
        <>
          <div className="h-px bg-border mx-5" />
          <div className="px-5 py-4 space-y-4">
            {/* Next review date */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest text-center">{t("review.next_date")}</p>
              <p className="text-lg font-bold text-foreground text-center" style={{ letterSpacing: "-0.02em" }}>{formatShort(reviewAt, lang)}</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={daysInput}
                  onChange={e => setDaysInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") applyDays(); }}
                  placeholder={t("review.days_placeholder")}
                  className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                  data-testid="input-review-date"
                />
                <button
                  onClick={applyDays}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap"
                >
                  {t("review.set_days")}
                </button>
              </div>
            </div>

            {/* Presets */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest text-center mb-2">{t("review.quick_set")}</p>
              <div className="grid grid-cols-3 gap-2">
                {getPresets(lang).map(p => (
                  <button
                    key={p.label}
                    onClick={() => applyPreset(p)}
                    className="rounded-xl border border-border bg-background py-2 px-3 text-center hover:bg-muted/50 transition-colors"
                  >
                    <p className="text-sm font-semibold text-foreground">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="h-px bg-border mx-5" />
        </>
      )}

      {/* Tags */}
      <div className="px-5 py-3 space-y-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t("review.tags_label")}</p>
        <TagsEditor card={card} onUpdate={onUpdate} readOnly={mirror} onBlocked={onBlocked} />
      </div>
      <div className="h-px bg-border mx-5" />
      {/* Scenario */}
      <div className="px-5 py-3 space-y-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t("review.scenario_label")}</p>
        <ScenarioEditor card={card} onUpdate={onUpdate} readOnly={mirror} onBlocked={onBlocked} />
      </div>
    </div>
  );
}

function ScenarioEditor({ card, onUpdate, readOnly, onBlocked }: { card: Card; onUpdate: (id: string, p: Partial<Card>) => void; readOnly?: boolean; onBlocked?: () => void }) {
  const { t } = useT();
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState(card.scenario ?? "");

  const save = () => {
    onUpdate(card.id, { scenario: raw.trim() || undefined });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex gap-2">
        <input
          autoFocus
          value={raw}
          onChange={e => setRaw(e.target.value)}
          onBlur={save}
          onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
          placeholder={t("card.scenario_placeholder")}
          className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
        />
      </div>
    );
  }

  return (
    <button
      onClick={() => {
        if (readOnly) { onBlocked?.(); return; }
        setRaw(card.scenario ?? "");
        setEditing(true);
      }}
      className="flex flex-wrap gap-1.5 min-h-[1.5rem] w-full text-left"
    >
      {card.scenario ? (
        <span className="px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground">{card.scenario}</span>
      ) : (
        <span className="flex items-center gap-1 text-xs text-muted-foreground/60">
          <Film size={11} /> {t("card.add_scenario")}
        </span>
      )}
    </button>
  );
}

function TagsEditor({ card, onUpdate, readOnly, onBlocked }: { card: Card; onUpdate: (id: string, p: Partial<Card>) => void; readOnly?: boolean; onBlocked?: () => void }) {
  const { t } = useT();
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState(card.tags.join(", "));

  const save = () => {
    const tags = raw.split(",").map(t => t.trim()).filter(Boolean);
    onUpdate(card.id, { tags });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex gap-2">
        <input
          autoFocus
          value={raw}
          onChange={e => setRaw(e.target.value)}
          onBlur={save}
          onKeyDown={e => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
          placeholder={t("card.tags_placeholder")}
          className="flex-1 rounded-xl border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
          data-testid="input-tags"
        />
      </div>
    );
  }

  return (
    <button
      onClick={() => {
        if (readOnly) { onBlocked?.(); return; }
        setRaw(card.tags.join(", "));
        setEditing(true);
      }}
      className="flex flex-wrap gap-1.5 min-h-[1.5rem] w-full text-left"
    >
      {card.tags.length > 0 ? (
        card.tags.map(tag => (
          <span key={tag} className="px-2 py-0.5 rounded-full bg-muted text-xs text-muted-foreground">{tag}</span>
        ))
      ) : (
        <span className="flex items-center gap-1 text-xs text-muted-foreground/60">
          <Tag size={11} /> {t("card.add_tags")}
        </span>
      )}
    </button>
  );
}

function SrsBtn({ label, sub, color, bgAlpha, borderAlpha, icon, flex, onClick, testId, muted }: {
  label: string; sub?: string; color: string; bgAlpha: string; borderAlpha: string;
  icon: ReactNode; flex?: string; onClick: () => void; testId: string; muted?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className="flex-1 flex flex-col items-center justify-center py-3 rounded-2xl border gap-1 transition-opacity hover:opacity-80 active:scale-95"
      style={{
        flex: flex ? `${flex}` : "1",
        borderColor: muted ? "hsl(var(--border))" : color + borderAlpha,
        backgroundColor: muted ? "hsl(var(--muted))" : color + bgAlpha,
      }}
    >
      <span style={{ color }}>{icon}</span>
      <span className="text-xs font-semibold" style={{ color, letterSpacing: "-0.01em" }}>{label}</span>
      {sub && <span className="text-[10px]" style={{ color: color + "aa" }}>{sub}</span>}
    </button>
  );
}

function SummaryRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium" style={{ color }}>{label}</span>
      <span className="text-sm font-bold text-foreground">{value}</span>
    </div>
  );
}
