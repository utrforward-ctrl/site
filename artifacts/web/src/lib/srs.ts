export type ReviewResult = "remember" | "forget" | "manual";

export type Card = {
  id: string;
  front: string;
  back: string;
  tags: string[];
  scenario?: string;
  createdAt: number;
  reviewAt: number;
  rememberCount: number;
  totalReviews?: number;
  forgetCount?: number;
  lastReviewAt?: number;
  lastReviewResult?: ReviewResult;
  updatedAt?: number;
};

const SCHEDULE_DAYS = [1, 4, 25, 120, 365];

/** Add local calendar days, preserving wall-clock time across DST changes. */
export function addDays(ms: number, days: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function applyRemember(card: Card): Partial<Card> {
  const count = card.rememberCount ?? 0;
  const days = SCHEDULE_DAYS[Math.min(count, SCHEDULE_DAYS.length - 1)];
  const now = Date.now();
  const reviewAt = addDays(startOfDay(now), days);
  return {
    reviewAt,
    rememberCount: Math.min(count + 1, SCHEDULE_DAYS.length),
    totalReviews: (card.totalReviews ?? 0) + 1,
    lastReviewAt: now,
    lastReviewResult: "remember",
    updatedAt: now,
  };
}

export function applyForget(card: Card): Partial<Card> {
  const now = Date.now();
  return {
    reviewAt: now,
    rememberCount: 0,
    totalReviews: (card.totalReviews ?? 0) + 1,
    forgetCount: (card.forgetCount ?? 0) + 1,
    lastReviewAt: now,
    lastReviewResult: "forget",
    updatedAt: now,
  };
}

export function applyManual(card: Card): Partial<Card> {
  const now = Date.now();
  return {
    reviewAt: Math.max(card.reviewAt, now),
    totalReviews: (card.totalReviews ?? 0) + 1,
    lastReviewAt: now,
    lastReviewResult: "manual",
    updatedAt: now,
  };
}

export function scheduleLabel(rememberCount: number, t: (key: string) => string): string {
  // Подпись прогресса под кнопкой «Помню» переводится (ключи review.next_*).
  const keys = ["review.next_1d", "review.next_4d", "review.next_25d", "review.next_120d", "review.next_365d"];
  return t(keys[Math.min(rememberCount, keys.length - 1)]);
}

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfTomorrow(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d.getTime();
}

export function isDue(card: Card): boolean {
  return card.reviewAt <= Date.now();
}

export function isOverdue(card: Card): boolean {
  return card.reviewAt < startOfDay(Date.now());
}

export function formatShort(ms: number, locale = "ru"): string {
  return new Date(ms).toLocaleString(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCreated(ms: number, locale = "ru"): string {
  return new Date(ms).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
