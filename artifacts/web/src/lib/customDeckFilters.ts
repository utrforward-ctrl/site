// Общая логика «Пользовательской колоды»: фильтры (localStorage) и очистка
// текста карточки от аудио-ссылок. Используется страницей custom-deck и
// печатью колод (PrintDeckDialog) — один источник правды для обеих.
import type { Card } from "@/lib/srs";

export const FILTERS_KEY = "uchebnoe_custom_deck_filters_v1";

const AUDIO_RE = /\/api\/audio\//;

export function hasAudio(text: string) {
  return AUDIO_RE.test(text);
}

export function stripAudio(text: string): string {
  return text
    .replace(/\[audio:[^\]]*\]\([^)]*\/api\/audio\/[^)]*\)/g, "")
    .replace(/https?:\/\/[^\s]*\/api\/audio\/[^\s]*/g, "")
    .replace(/\/api\/audio\/[^\s]*/g, "")
    .trim();
}

export function dayStart(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
export function dayEnd(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export type AudioFilter = "any" | "yes" | "no";

export interface Filters {
  tag: string;
  scenario: string;
  word: string;
  dateFrom: string;
  dateTo: string;
  audio: AudioFilter;
}

export const DEFAULT_FILTERS: Filters = {
  tag: "",
  scenario: "",
  word: "",
  dateFrom: "",
  dateTo: "",
  audio: "any",
};

export function loadFilters(): Filters {
  try {
    const raw = localStorage.getItem(FILTERS_KEY);
    if (!raw) return DEFAULT_FILTERS;
    return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export function saveFilters(f: Filters) {
  localStorage.setItem(FILTERS_KEY, JSON.stringify(f));
}

export function applyFilters(cards: Card[], f: Filters): Card[] {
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
