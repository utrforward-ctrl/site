import type { Card } from "@/lib/srs";

export type Translate = (key: string) => string;

// Разделитель CSV зависит от локали Excel/таблиц: для этих языков запятая,
// для остальных точка с запятой (иначе Excel делит всё в одну колонку).
const COMMA_LANGS = new Set(["en", "hi", "ja", "ko"]);

function delimiterFor(lang: string): string {
  return COMMA_LANGS.has(lang) ? "," : ";";
}

// Даты пишем в одном формате для всех языков: ДД.ММ.ГГГГ, ЧЧ:ММ (его же понимает импорт).
function fmt(ms: number): string {
  return new Date(ms).toLocaleString("ru", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function csvEscape(value: string, delim: string): string {
  const v = String(value ?? "");
  if (v.includes('"') || v.includes("\n") || v.includes("\r") || v.includes(delim)) {
    return '"' + v.replace(/"/g, '""') + '"';
  }
  return v;
}

function toCsv(rows: (string | number)[][], delim: string): string {
  return rows.map((r) => r.map((c) => csvEscape(String(c), delim)).join(delim)).join("\r\n");
}

// BOM в начале — чтобы Excel сразу распознал UTF-8 и русский текст не превратился в кракозябры.
function download(content: string, filename: string): void {
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportCardsToCsv(cards: Card[], t: Translate, lang: string): void {
  const delim = delimiterFor(lang);
  const rows: (string | number)[][] = [
    [
      t("exp.col_num"), t("exp.col_front"), t("exp.col_back"), t("exp.col_tags"), t("exp.col_scenario"),
      t("exp.col_created"), t("exp.col_review"), t("exp.col_remember"), t("exp.col_total"), t("exp.col_forget"),
      t("exp.col_last_review"), t("exp.col_last_result"),
    ],
  ];

  const resultLabel: Record<string, string> = {
    remember: t("exp.result_remember"),
    forget: t("exp.result_forget"),
    manual: t("exp.result_manual"),
  };

  cards.forEach((c, i) => {
    rows.push([
      i + 1,
      c.front,
      c.back,
      c.tags.join(", "),
      c.scenario ?? "",
      fmt(c.createdAt),
      fmt(c.reviewAt),
      c.rememberCount,
      c.totalReviews ?? 0,
      c.forgetCount ?? 0,
      c.lastReviewAt ? fmt(c.lastReviewAt) : "",
      c.lastReviewResult ? (resultLabel[c.lastReviewResult] ?? c.lastReviewResult) : "",
    ]);
  });

  const now = new Date();
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  download(toCsv(rows, delim), `linghammer_cards_${date}.csv`);
}

export function downloadCsvTemplate(t: Translate, lang: string): void {
  const delim = delimiterFor(lang);
  const req = t("exp.required");
  const opt = t("exp.optional");
  const h = (base: string, suffix: string) => `${base} (${suffix})`;

  const headers: string[] = [
    t("exp.col_num"),
    h(t("exp.col_front"), req),
    h(t("exp.col_back"), req),
    h(t("exp.col_tags"), opt),
    h(t("exp.col_scenario"), opt),
    h(t("exp.col_created"), opt),
    h(t("exp.col_review"), opt),
    h(t("exp.col_remember"), opt),
    h(t("exp.col_total"), opt),
    h(t("exp.col_forget"), opt),
    h(t("exp.col_last_review"), opt),
    h(t("exp.col_last_result"), opt),
  ];

  download(toCsv([headers], delim), "linghammer_cards_template.csv");
}
