import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { useCards } from "@/contexts/CardsContext";
import { Layout } from "@/components/layout";
import { exportCardsToExcel } from "@/lib/exportExcel";
import { AudioRecorder } from "@/components/AudioRecorder";
import { useLocation } from "wouter";
import {
  SlidersHorizontal, Play, FileSpreadsheet, Tag, Film, X,
  Calendar, Mic, Trash2, ChevronRight, Volume2,
} from "lucide-react";
import type { Card } from "@/lib/srs";
import { extractAudioUrls } from "@/components/LinkifiedText";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";

const FILTERS_KEY = "uchebnoe_custom_deck_filters_v1";
const CUSTOM_IDS_KEY = "uchebnoe_custom_deck_ids";

const AUDIO_RE = /\/api\/audio\//;

function hasAudio(text: string) {
  return AUDIO_RE.test(text);
}

function stripAudio(text: string): string {
  return text
    .replace(/\[audio:[^\]]*\]\([^)]*\/api\/audio\/[^)]*\)/g, "")
    .replace(/https?:\/\/[^\s]*\/api\/audio\/[^\s]*/g, "")
    .replace(/\/api\/audio\/[^\s]*/g, "")
    .trim();
}

function dayStart(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function dayEnd(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

type AudioFilter = "any" | "yes" | "no";

interface Filters {
  tag: string;
  scenario: string;
  word: string;
  dateFrom: string;
  dateTo: string;
  audio: AudioFilter;
}

const DEFAULT_FILTERS: Filters = {
  tag: "",
  scenario: "",
  word: "",
  dateFrom: "",
  dateTo: "",
  audio: "any",
};

function loadFilters(): Filters {
  try {
    const raw = localStorage.getItem(FILTERS_KEY);
    if (!raw) return DEFAULT_FILTERS;
    return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_FILTERS;
  }
}

function saveFilters(f: Filters) {
  localStorage.setItem(FILTERS_KEY, JSON.stringify(f));
}

function applyFilters(cards: Card[], f: Filters): Card[] {
  return cards.filter(c => {
    if (f.tag.trim()) {
      const t = f.tag.trim().toLowerCase();
      if (!c.tags.some(tag => tag.toLowerCase() === t)) return false;
    }
    if (f.scenario.trim()) {
      const s = f.scenario.trim().toLowerCase();
      if ((c.scenario ?? "").toLowerCase() !== s) return false;
    }
    if (f.word.trim()) {
      const w = f.word.trim().toLowerCase();
      if (![c.front, c.back].join(" ").toLowerCase().includes(w)) return false;
    }
    if (f.dateFrom) {
      if ((c.createdAt ?? 0) < dayStart(f.dateFrom)) return false;
    }
    if (f.dateTo) {
      if ((c.createdAt ?? 0) > dayEnd(f.dateTo)) return false;
    }
    if (f.audio === "yes") {
      if (!hasAudio(c.front) || !hasAudio(c.back)) return false;
    }
    if (f.audio === "no") {
      if (hasAudio(c.front) || hasAudio(c.back)) return false;
    }
    return true;
  });
}

// ── Sub-view: add audio card-by-card ──────────────────────────────────────
function AddAudioView({
  cards,
  onUpdate,
  onDone,
  t,
}: {
  cards: Card[];
  onUpdate: (id: string, updates: Partial<Card>) => void;
  onDone: () => void;
  t: (k: string) => string;
}) {
  const [idx, setIdx] = useState(0);

  if (cards.length === 0) {
    return (
      <div className="text-sm text-muted-foreground py-4 text-center">
        {t("cdeck.no_cards")}
      </div>
    );
  }

  const card = cards[idx];
  const isLast = idx === cards.length - 1;

  function next() {
    if (isLast) onDone();
    else setIdx(i => i + 1);
  }

  function appendAudio(side: "front" | "back", url: string) {
    const current = card[side];
    const updated = current ? `${current}\n${url}` : url;
    onUpdate(card.id, { [side]: updated });
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        {t("cdeck.add_audio_progress")} {idx + 1} {t("cdeck.of")} {cards.length}
      </p>

      {/* Front */}
      <div className="rounded-xl border border-border bg-background p-3 space-y-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {t("cdeck.add_audio_front")}
        </p>
        <p className="text-sm text-foreground whitespace-pre-wrap break-words min-h-[2rem]">
          {stripAudio(card.front) || <span className="text-muted-foreground italic">—</span>}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <AudioRecorder onRecorded={url => appendAudio("front", url)} />
          {hasAudio(card.front) && (
            <span className="text-xs text-emerald-500">{t("cdeck.has_audio")}</span>
          )}
        </div>
      </div>

      {/* Back */}
      <div className="rounded-xl border border-border bg-background p-3 space-y-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {t("cdeck.add_audio_back")}
        </p>
        <p className="text-sm text-foreground whitespace-pre-wrap break-words min-h-[2rem]">
          {stripAudio(card.back) || <span className="text-muted-foreground italic">—</span>}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <AudioRecorder onRecorded={url => appendAudio("back", url)} />
          {hasAudio(card.back) && (
            <span className="text-xs text-emerald-500">{t("cdeck.has_audio")}</span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-2 pt-1">
        <button
          onClick={next}
          className="flex-1 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          {isLast ? t("cdeck.add_audio_done") : t("cdeck.add_audio_skip")}
        </button>
      </div>
    </div>
  );
}

// ── Action block helper ──────────────────────────────────────────────────
function ActionBlock({
  icon,
  title,
  desc,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-start gap-2">
        <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
        <div>
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{desc}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="border-t border-border" />;
}

function FeedbackMsg({ msg, ok }: { msg: string; ok?: boolean }) {
  return (
    <p className={`text-xs mt-1 ${ok !== false ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
      {msg}
    </p>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────
export default function CustomDeck() {
  const { t } = useT();
  const { cards, updateCard } = useCards();
  const [, navigate] = useLocation();

  const [filters, setFilters] = useState<Filters>(loadFilters);
  const allTags = useMemo(() => [...new Set(cards.flatMap(c => c.tags))].sort(), [cards]);
  const allScenarios = useMemo(() => [...new Set(cards.map(c => c.scenario).filter((s): s is string => Boolean(s)))].sort(), [cards]);

  const filteredCards = useMemo(() => applyFilters(cards, filters), [cards, filters]);

  const { start: startAudioSession } = useAudioPlayer();
  const audioCards = useMemo(
    () => filteredCards.filter(c => extractAudioUrls(c.front).length > 0 && extractAudioUrls(c.back).length > 0),
    [filteredCards]
  );

  const updateFilter = useCallback(<K extends keyof Filters>(key: K, val: Filters[K]) => {
    setFilters(prev => {
      const next = { ...prev, [key]: val };
      saveFilters(next);
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    saveFilters(DEFAULT_FILTERS);
  }, []);

  const hasActiveFilters =
    filters.tag || filters.scenario || filters.word || filters.dateFrom || filters.dateTo || filters.audio !== "any";

  // ── Action: play ──
  const handlePlay = useCallback(() => {
    if (filteredCards.length === 0) return;
    sessionStorage.setItem(CUSTOM_IDS_KEY, JSON.stringify(filteredCards.map(c => c.id)));
    navigate("/session?deck=custom");
  }, [filteredCards, navigate]);

  // ── Action: background listening ──
  const handleListen = useCallback(() => {
    if (audioCards.length === 0) return;
    startAudioSession(audioCards, t("cdeck.title"));
  }, [audioCards, startAudioSession, t]);

  // ── Action: export ──
  const handleExport = useCallback(() => {
    exportCardsToExcel(filteredCards);
  }, [filteredCards]);

  // ── Action: set scenario ──
  const [setScenarioInput, setSetScenarioInput] = useState("");
  const [setScenarioDone, setSetScenarioDone] = useState(false);

  const handleSetScenario = useCallback(() => {
    const scenario = setScenarioInput.trim();
    if (!scenario) return;
    filteredCards.forEach(c => {
      updateCard(c.id, { scenario });
    });
    setSetScenarioDone(true);
    setSetScenarioInput("");
    setTimeout(() => setSetScenarioDone(false), 2500);
  }, [setScenarioInput, filteredCards, updateCard]);

  // ── Action: remove scenario ──
  const [removeScenarioDone, setRemoveScenarioDone] = useState(false);

  const handleRemoveScenario = useCallback(() => {
    filteredCards.forEach(c => {
      if (c.scenario) {
        updateCard(c.id, { scenario: "" });
      }
    });
    setRemoveScenarioDone(true);
    setTimeout(() => setRemoveScenarioDone(false), 2500);
  }, [filteredCards, updateCard]);

  // ── Action: add tag ──
  const [addTagInput, setAddTagInput] = useState("");
  const [addTagDone, setAddTagDone] = useState(false);

  const handleAddTag = useCallback(() => {
    const tag = addTagInput.trim();
    if (!tag) return;
    filteredCards.forEach(c => {
      if (!c.tags.includes(tag)) {
        updateCard(c.id, { tags: [...c.tags, tag] });
      }
    });
    setAddTagDone(true);
    setAddTagInput("");
    setTimeout(() => setAddTagDone(false), 2500);
  }, [addTagInput, filteredCards, updateCard]);

  // ── Action: remove tag ──
  const [removeTagInput, setRemoveTagInput] = useState("");
  const [removeTagDone, setRemoveTagDone] = useState(false);

  const handleRemoveTag = useCallback(() => {
    const tag = removeTagInput.trim();
    if (!tag) return;
    filteredCards.forEach(c => {
      if (c.tags.includes(tag)) {
        updateCard(c.id, { tags: c.tags.filter(t => t !== tag) });
      }
    });
    setRemoveTagDone(true);
    setRemoveTagInput("");
    setTimeout(() => setRemoveTagDone(false), 2500);
  }, [removeTagInput, filteredCards, updateCard]);

  // ── Action: change date ──
  const [newDateInput, setNewDateInput] = useState("");
  const [pendingDate, setPendingDate] = useState(false);
  const [dateDone, setDateDone] = useState(false);

  const handleDateConfirm = useCallback(() => {
    if (!newDateInput) return;
    const ts = dayStart(newDateInput);
    const now = Date.now();
    filteredCards.forEach(c => {
      updateCard(c.id, {
        createdAt: ts,
        rememberCount: 0,
        reviewAt: now,
      });
    });
    setDateDone(true);
    setNewDateInput("");
    setPendingDate(false);
    setTimeout(() => setDateDone(false), 2500);
  }, [newDateInput, filteredCards, updateCard]);

  // ── Action: delete audio ──
  const [pendingDelAudio, setPendingDelAudio] = useState(false);
  const [delAudioDone, setDelAudioDone] = useState(false);

  const handleDelAudioConfirm = useCallback(() => {
    filteredCards.forEach(c => {
      const front = stripAudio(c.front);
      const back = stripAudio(c.back);
      if (front !== c.front || back !== c.back) {
        updateCard(c.id, { front, back });
      }
    });
    setDelAudioDone(true);
    setPendingDelAudio(false);
    setTimeout(() => setDelAudioDone(false), 2500);
  }, [filteredCards, updateCard]);

  // ── Action: add audio (sub-view) ──
  const [addAudioMode, setAddAudioMode] = useState(false);

  // Snapshot filtered cards for the add-audio walk (so filters don't shift under us)
  const addAudioCardsRef = useRef<Card[]>([]);
  function startAddAudio() {
    addAudioCardsRef.current = [...filteredCards];
    setAddAudioMode(true);
  }

  if (addAudioMode) {
    return (
      <Layout>
        <div className="p-5 space-y-5 max-w-md mx-auto">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-foreground">{t("cdeck.add_audio")}</h1>
            <button
              onClick={() => setAddAudioMode(false)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <X size={18} />
            </button>
          </div>
          <AddAudioView
            cards={addAudioCardsRef.current}
            onUpdate={updateCard}
            onDone={() => setAddAudioMode(false)}
            t={t}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-5 space-y-5 max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/settings")}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {t("cdeck.back")}
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("cdeck.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("cdeck.desc")}</p>
        </div>

        {/* ── Filters block ── */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-muted-foreground" />
              <p className="font-semibold text-foreground">{t("cdeck.filters")}</p>
            </div>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
              >
                <X size={12} /> {t("cdeck.reset")}
              </button>
            )}
          </div>

          {/* Tag filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t("cdeck.filter_tag")}
            </label>
            <datalist id="cdeck-tags-list">
              {allTags.map(tag => <option key={tag} value={tag} />)}
            </datalist>
            <input
              type="text"
              list="cdeck-tags-list"
              value={filters.tag}
              onChange={e => updateFilter("tag", e.target.value)}
              placeholder={t("cdeck.filter_tag_ph")}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Scenario filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t("cdeck.filter_scenario")}
            </label>
            <datalist id="cdeck-scenarios-list">
              {allScenarios.map(s => <option key={s} value={s} />)}
            </datalist>
            <input
              type="text"
              list="cdeck-scenarios-list"
              value={filters.scenario}
              onChange={e => updateFilter("scenario", e.target.value)}
              placeholder={t("cdeck.filter_scenario_ph")}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Word filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t("cdeck.filter_word")}
            </label>
            <input
              type="text"
              value={filters.word}
              onChange={e => updateFilter("word", e.target.value)}
              placeholder={t("cdeck.filter_word_ph")}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Date range */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
              <Calendar size={11} />
              {t("cdeck.filter_date_from")}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={filters.dateFrom}
                onChange={e => updateFilter("dateFrom", e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <span className="text-xs text-muted-foreground shrink-0">{t("cdeck.filter_date_to")}</span>
              <input
                type="date"
                value={filters.dateTo}
                onChange={e => updateFilter("dateTo", e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Audio filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t("cdeck.filter_audio")}
            </label>
            <div className="flex gap-2">
              {(["any", "yes", "no"] as AudioFilter[]).map(v => (
                <button
                  key={v}
                  onClick={() => updateFilter("audio", v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    filters.audio === v
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-border text-foreground hover:bg-muted/50"
                  }`}
                >
                  {t(`cdeck.audio_${v}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Count badge */}
          <div className="pt-1 border-t border-border">
            <p className="text-sm font-semibold text-foreground">
              <span className="text-2xl font-bold" style={{ letterSpacing: "-0.04em" }}>
                {filteredCards.length}
              </span>{" "}
              <span className="text-muted-foreground">{t("cdeck.deck_count")}</span>
            </p>
          </div>
        </div>

        {/* ── Actions block ── */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
          <p className="font-semibold text-foreground">{t("cdeck.actions")}</p>

          {filteredCards.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("cdeck.no_cards")}</p>
          ) : (
            <>
              {/* Play */}
              <ActionBlock
                icon={<Play size={14} />}
                title={t("cdeck.play")}
                desc={`${filteredCards.length} ${t("cdeck.deck_count")}`}
              >
                <button
                  onClick={handlePlay}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <Play size={13} />
                  {t("cdeck.play")}
                </button>
              </ActionBlock>

              <Divider />

              {/* Background listening */}
              <ActionBlock
                icon={<Volume2 size={14} />}
                title={t("cdeck.listen")}
                desc={t("cdeck.listen_desc")}
              >
                {audioCards.length > 0 ? (
                  <button
                    onClick={handleListen}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <Volume2 size={13} />
                    {t("audio.play")}
                    <span className="text-xs text-muted-foreground">({audioCards.length})</span>
                  </button>
                ) : (
                  <p className="text-xs text-muted-foreground">{t("cdeck.listen_none")}</p>
                )}
              </ActionBlock>

              <Divider />

              {/* Export */}
              <ActionBlock
                icon={<FileSpreadsheet size={14} />}
                title={t("cdeck.export")}
                desc={`${filteredCards.length} ${t("cdeck.deck_count")}`}
              >
                <button
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                >
                  <FileSpreadsheet size={13} />
                  {t("cdeck.export")}
                </button>
              </ActionBlock>

              <Divider />

              {/* Set scenario */}
              <ActionBlock
                icon={<Film size={14} />}
                title={t("cdeck.set_scenario")}
                desc={t("cdeck.set_scenario_desc")}
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={setScenarioInput}
                    onChange={e => { setSetScenarioInput(e.target.value); setSetScenarioDone(false); }}
                    placeholder={t("cdeck.enter_scenario")}
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    onKeyDown={e => e.key === "Enter" && handleSetScenario()}
                  />
                  <button
                    onClick={handleSetScenario}
                    disabled={!setScenarioInput.trim()}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40"
                  >
                    {t("cdeck.set_scenario_btn")}
                  </button>
                </div>
                {setScenarioDone && <FeedbackMsg msg={t("cdeck.done_scenario_set")} />}
              </ActionBlock>

              <Divider />

              {/* Remove scenario */}
              <ActionBlock
                icon={<Film size={14} />}
                title={t("cdeck.remove_scenario")}
                desc={t("cdeck.remove_scenario_desc")}
              >
                <button
                  onClick={handleRemoveScenario}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Film size={13} />
                  {t("cdeck.remove_scenario_btn")}
                </button>
                {removeScenarioDone && <FeedbackMsg msg={t("cdeck.done_scenario_remove")} />}
              </ActionBlock>

              <Divider />

              {/* Add tag */}
              <ActionBlock
                icon={<Tag size={14} />}
                title={t("cdeck.add_tag")}
                desc={t("cdeck.add_tag_desc")}
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={addTagInput}
                    onChange={e => { setAddTagInput(e.target.value); setAddTagDone(false); }}
                    placeholder={t("cdeck.enter_tag")}
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    onKeyDown={e => e.key === "Enter" && handleAddTag()}
                  />
                  <button
                    onClick={handleAddTag}
                    disabled={!addTagInput.trim()}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40"
                  >
                    {t("cdeck.add_tag_btn")}
                  </button>
                </div>
                {addTagDone && <FeedbackMsg msg={t("cdeck.done_tag_add")} />}
              </ActionBlock>

              <Divider />

              {/* Remove tag */}
              <ActionBlock
                icon={<Tag size={14} />}
                title={t("cdeck.remove_tag")}
                desc={t("cdeck.remove_tag_desc")}
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={removeTagInput}
                    onChange={e => { setRemoveTagInput(e.target.value); setRemoveTagDone(false); }}
                    placeholder={t("cdeck.enter_tag")}
                    className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    onKeyDown={e => e.key === "Enter" && handleRemoveTag()}
                  />
                  <button
                    onClick={handleRemoveTag}
                    disabled={!removeTagInput.trim()}
                    className="px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
                  >
                    {t("cdeck.remove_tag_btn")}
                  </button>
                </div>
                {removeTagDone && <FeedbackMsg msg={t("cdeck.done_tag_remove")} />}
              </ActionBlock>

              <Divider />

              {/* Change date */}
              <ActionBlock
                icon={<Calendar size={14} />}
                title={t("cdeck.change_date")}
                desc={t("cdeck.change_date_warn")}
              >
                <input
                  type="date"
                  value={newDateInput}
                  onChange={e => { setNewDateInput(e.target.value); setPendingDate(false); setDateDone(false); }}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {newDateInput && !pendingDate && !dateDone && (
                  <button
                    onClick={() => setPendingDate(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <ChevronRight size={13} />
                    {t("cdeck.change_date_btn")}
                  </button>
                )}
                {pendingDate && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                      → {filteredCards.length} {t("cdeck.deck_count")}
                    </span>
                    <button
                      onClick={handleDateConfirm}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
                    >
                      {t("cdeck.confirm")}
                    </button>
                    <button
                      onClick={() => setPendingDate(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
                    >
                      {t("cdeck.cancel")}
                    </button>
                  </div>
                )}
                {dateDone && <FeedbackMsg msg={t("cdeck.done_date")} />}
              </ActionBlock>

              <Divider />

              {/* Delete audio */}
              <ActionBlock
                icon={<Trash2 size={14} />}
                title={t("cdeck.delete_audio")}
                desc={t("cdeck.delete_audio_desc")}
              >
                {!pendingDelAudio ? (
                  <button
                    onClick={() => { setPendingDelAudio(true); setDelAudioDone(false); }}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                  >
                    <Trash2 size={13} />
                    {t("cdeck.delete_audio_btn")}
                  </button>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-full text-xs font-medium text-red-600">
                      {t("cdeck.delete_audio_warn")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      → {filteredCards.length} {t("cdeck.deck_count")}
                    </span>
                    <button
                      onClick={handleDelAudioConfirm}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
                    >
                      {t("cdeck.confirm")}
                    </button>
                    <button
                      onClick={() => setPendingDelAudio(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
                    >
                      {t("cdeck.cancel")}
                    </button>
                  </div>
                )}
                {delAudioDone && <FeedbackMsg msg={t("cdeck.done_audio_delete")} />}
              </ActionBlock>

              <Divider />

              {/* Add audio */}
              <ActionBlock
                icon={<Mic size={14} />}
                title={t("cdeck.add_audio")}
                desc={t("cdeck.add_audio_desc")}
              >
                <button
                  onClick={startAddAudio}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Mic size={13} />
                  {t("cdeck.add_audio")}
                  <span className="text-muted-foreground text-xs ml-1">
                    ({filteredCards.length})
                  </span>
                </button>
              </ActionBlock>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}