import { createContext, useContext, useRef, useState, useCallback, useEffect, type ReactNode } from "react";
import { Volume2, Play, Pause, X, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useCards, requestAudioPlay } from "@/contexts/CardsContext";
import { extractAudioUrls } from "@/components/LinkifiedText";
import type { Card } from "@/lib/srs";

type Side = "front" | "back";

interface QueueItem {
  cardIndex: number; // index within the passed cards array (0-based)
  side: Side;
  url: string;
}

interface AudioPlayerState {
  active: boolean;
  status: "playing" | "paused" | "done";
  label: string;
  cardNum: number;   // 1-based
  cardsTotal: number;
  side: Side;
  limitNotice: boolean;
}

interface AudioPlayerApi extends AudioPlayerState {
  start: (cards: Card[], label: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  skipToCard: (delta: number) => void;
}

const AudioPlayerContext = createContext<AudioPlayerApi | null>(null);

export function useAudioPlayer(): AudioPlayerApi {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) throw new Error("useAudioPlayer must be used within AudioPlayerProvider");
  return ctx;
}

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const { plan } = useCards();

  const [state, setState] = useState<AudioPlayerState>({
    active: false,
    status: "playing",
    label: "",
    cardNum: 0,
    cardsTotal: 0,
    side: "front",
    limitNotice: false,
  });

  const queueRef = useRef<QueueItem[]>([]);
  const cardsRef = useRef<Card[]>([]);
  const generationRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentIdxRef = useRef(0);
  const endedRef = useRef(false);
  const playItemRef = useRef<(idx: number) => void>(() => {});

  const clearTimer = () => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  };

  const killAudio = () => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      try { audioRef.current.src = ""; } catch { /* noop */ }
      audioRef.current = null;
    }
  };

  const stop = useCallback(() => {
    generationRef.current++;
    clearTimer();
    killAudio();
    queueRef.current = [];
    endedRef.current = false;
    setState(s => ({ ...s, active: false, status: "playing", limitNotice: false }));
  }, []);

  // Engine: play queue item idx. Recursive via ref to avoid stale closures.
  playItemRef.current = (idx: number) => {
    const queue = queueRef.current;
    if (idx >= queue.length) {
      setState(s => ({ ...s, status: "done" }));
      return;
    }
    const gen = generationRef.current;
    const item = queue[idx];
    currentIdxRef.current = idx;
    endedRef.current = false;
    setState(s => ({
      ...s,
      active: true,
      status: "playing",
      cardNum: item.cardIndex + 1,
      side: item.side,
    }));

    const proceed = (allowed: boolean) => {
      if (gen !== generationRef.current) return;
      if (!allowed) {
        setState(s => ({ ...s, limitNotice: true }));
        timerRef.current = setTimeout(() => {
          if (gen !== generationRef.current) return;
          setState(s => ({ ...s, limitNotice: false }));
          playItemRef.current(idx + 1);
        }, 2000);
        return;
      }
      const audio = new Audio(item.url);
      audioRef.current = audio;
      audio.onended = () => {
        if (gen !== generationRef.current) return;
        endedRef.current = true;
        const gap = audio.duration > 0 ? audio.duration * 1000 : 2000;
        timerRef.current = setTimeout(() => {
          if (gen !== generationRef.current) return;
          playItemRef.current(idx + 1);
        }, gap);
      };
      audio.onerror = () => {
        if (gen !== generationRef.current) return;
        timerRef.current = setTimeout(() => {
          if (gen !== generationRef.current) return;
          playItemRef.current(idx + 1);
        }, 500);
      };
      audio.play().catch(() => {
        if (gen !== generationRef.current) return;
        timerRef.current = setTimeout(() => {
          if (gen !== generationRef.current) return;
          playItemRef.current(idx + 1);
        }, 500);
      });
    };

    if (plan?.plan === "free") {
      requestAudioPlay(item.url).then(res => proceed(res !== "denied")).catch(() => proceed(true));
    } else {
      proceed(true);
    }
  };

  const start = useCallback((cards: Card[], label: string) => {
    generationRef.current++;
    clearTimer();
    killAudio();
    const queue: QueueItem[] = [];
    cards.forEach((card, cardIndex) => {
      extractAudioUrls(card.front).forEach(url => queue.push({ cardIndex, side: "front", url }));
      extractAudioUrls(card.back).forEach(url => queue.push({ cardIndex, side: "back", url }));
    });
    if (queue.length === 0) return;
    queueRef.current = queue;
    cardsRef.current = cards;
    endedRef.current = false;
    setState(s => ({
      ...s,
      active: true,
      status: "playing",
      label,
      cardNum: queue[0].cardIndex + 1,
      cardsTotal: cards.length,
      side: queue[0].side,
      limitNotice: false,
    }));
    playItemRef.current(0);
  }, []);

  const pause = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (audioRef.current && !endedRef.current) audioRef.current.pause();
    setState(s => (s.active ? { ...s, status: "paused" } : s));
  }, []);

  const resume = useCallback(() => {
    const gen = generationRef.current;
    if (audioRef.current && !endedRef.current) {
      // continue the current file from the pause point
      audioRef.current.onended = () => {
        if (gen !== generationRef.current) return;
        endedRef.current = true;
        const dur = audioRef.current?.duration ?? 0;
        const gap = dur > 0 ? dur * 1000 : 2000;
        timerRef.current = setTimeout(() => {
          if (gen !== generationRef.current) return;
          playItemRef.current(currentIdxRef.current + 1);
        }, gap);
      };
      audioRef.current.play().catch(() => {
        if (gen !== generationRef.current) return;
        timerRef.current = setTimeout(() => {
          if (gen !== generationRef.current) return;
          playItemRef.current(currentIdxRef.current + 1);
        }, 500);
      });
    } else {
      // paused during the gap between files: move on to the next item
      playItemRef.current(currentIdxRef.current + 1);
    }
    setState(s => (s.active ? { ...s, status: "playing" } : s));
  }, []);

  // Перемотка на соседнюю карточку (не файл): delta = -1 / +1.
  const skipToCard = useCallback((delta: number) => {
    const queue = queueRef.current;
    if (queue.length === 0) return;
    const curCard = queue[currentIdxRef.current]?.cardIndex;
    if (curCard == null) return;
    const target = curCard + delta;
    if (target < 0 || target >= cardsRef.current.length) return;
    const idx = queue.findIndex(q => q.cardIndex === target);
    if (idx < 0) return;
    generationRef.current++;
    clearTimer();
    killAudio();
    endedRef.current = false;
    playItemRef.current(idx);
  }, []);

  const api: AudioPlayerApi = {
    ...state,
    start,
    pause,
    resume,
    stop,
    skipToCard,
  };

  // Stop playback when the provider unmounts (account switch, logout).
  useEffect(() => () => { generationRef.current++; clearTimer(); killAudio(); }, []);

  const fmt = (key: string, n: number, total: number) =>
    t(key).replace("{n}", String(n)).replace("{total}", String(total));

  return (
    <AudioPlayerContext.Provider value={api}>
      {children}
      {state.active && (
        <div
          data-testid="audio-mini-player"
          className="fixed bottom-4 right-4 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card shadow-xl"
        >
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Volume2 size={15} className={`text-primary shrink-0 ${state.status === "playing" ? "animate-pulse" : ""}`} />
                <span className="text-sm font-semibold text-foreground truncate">{state.label}</span>
              </div>
              <button
                onClick={stop}
                title={t("audio.stop")}
                className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {state.status === "done" ? (
              <div className="flex items-center gap-2 py-1">
                <CheckCircle2 size={16} className="text-primary shrink-0" />
                <span className="text-sm font-medium text-foreground">{t("audio.done")}</span>
                <span className="text-xs text-muted-foreground">
                  {t("audio.cards_done").replace("{n}", String(state.cardsTotal))}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{fmt("audio.card_progress", state.cardNum, state.cardsTotal)}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-foreground">
                    {state.side === "front" ? t("audio.question") : t("audio.answer")}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${state.cardsTotal ? (state.cardNum / state.cardsTotal) * 100 : 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => skipToCard(-1)}
                    title={t("audio.prev_card")}
                    data-testid="audio-prev-card"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {state.status === "playing" ? (
                    <button
                      onClick={pause}
                      title={t("audio.pause")}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <Pause size={15} />
                    </button>
                  ) : (
                    <button
                      onClick={resume}
                      title={t("audio.play")}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      <Play size={15} />
                    </button>
                  )}
                  <button
                    onClick={() => skipToCard(1)}
                    title={t("audio.next_card")}
                    data-testid="audio-next-card"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </>
            )}

            {state.limitNotice && (
              <p className="text-xs text-red-500">{t("audio.limit")}</p>
            )}
          </div>
        </div>
      )}
    </AudioPlayerContext.Provider>
  );
}
