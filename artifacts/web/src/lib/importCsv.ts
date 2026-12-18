import type { Card } from "@/lib/srs";
import { parseImportDate } from "./importDate";
import { EXTRA_15 } from "./i18n-extra-15";

export type Translate = (key: string) => string;

export type ImportResult = {
  cards: Card[];
  skipped: number;
};

// ── Распознавание заголовков на любом из 21 языков (+ старые русские шаблоны) ──

const COLUMN_KEYS: Record<string, string> = {
  "exp.col_num": "num",
  "exp.col_front": "front",
  "exp.col_back": "back",
  "exp.col_tags": "tags",
  "exp.col_scenario": "scenario",
  "exp.col_created": "created",
  "exp.col_review": "review",
  "exp.col_remember": "remember",
  "exp.col_total": "total",
  "exp.col_forget": "forget",
  "exp.col_last_review": "last_review",
  "exp.col_last_result": "last_result",
};

function normalizeHeader(s: string): string {
  return s.replace(/^\uFEFF/, "").trim().replace(/\s+/g, " ").toLowerCase();
}

// Убирает последний суффикс в скобках: "(обязательно)", "(required)", "(opcional)"...
function stripParens(s: string): string {
  return s.replace(/\s*\([^()]*\)\s*$/, "");
}

const headerAliases = new Map<string, string>();
const resultAliases = new Map<string, Card["lastReviewResult"]>();

for (const langPack of Object.values(EXTRA_15)) {
  for (const [expKey, colId] of Object.entries(COLUMN_KEYS)) {
    const base = langPack[expKey];
    if (!base) continue;
    const n = normalizeHeader(base);
    if (n && !headerAliases.has(n)) headerAliases.set(n, colId);
    const stripped = normalizeHeader(stripParens(base));
    if (stripped && !headerAliases.has(stripped)) headerAliases.set(stripped, colId);
    const stripped2 = normalizeHeader(stripParens(stripParens(base)));
    if (stripped2 && stripped2 !== stripped && !headerAliases.has(stripped2)) headerAliases.set(stripped2, colId);
  }
  const rr: [string, Card["lastReviewResult"]][] = [
    ["exp.result_remember", "remember"],
    ["exp.result_forget", "forget"],
    ["exp.result_manual", "manual"],
  ];
  for (const [k, v] of rr) {
    const n = normalizeHeader(langPack[k] ?? "");
    if (n && !resultAliases.has(n)) resultAliases.set(n, v);
  }
}
// Канонические английские значения (принимались и раньше)
resultAliases.set("remember", "remember");
resultAliases.set("forget", "forget");
resultAliases.set("manual", "manual");

function columnForHeader(raw: string): string | undefined {
  let n = normalizeHeader(raw);
  for (let i = 0; i < 3 && n; i++) {
    const hit = headerAliases.get(n);
    if (hit) return hit;
    const next = normalizeHeader(stripParens(n));
    if (next === n) break;
    n = next;
  }
  return undefined;
}

// ── Разбор CSV (RFC 4180: кавычки, переводы строк внутри ячеек) ──

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r\n|\n|\r/, 1)[0] ?? "";
  const semis = (firstLine.match(/;/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  return commas > semis ? "," : ";";
}

function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const delim = detectDelimiter(src);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i++;
        }
      } else {
        field += ch;
        i++;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i++;
    } else if (ch === delim) {
      row.push(field);
      field = "";
      i++;
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else {
      field += ch;
      i++;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // пустые строки не считаются данными
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

// ── Чтение чисел и дат ──

function num(v: string | undefined): number | undefined {
  const s = (v ?? "").trim();
  if (s === "") return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : undefined;
}

// ── Импорт ──

export function importCardsFromCsv(text: string, t: Translate): ImportResult {
  const rows = parseCsv(text);
  if (rows.length === 0) {
    throw new Error(t("exp.err_columns")
      .replace("{front}", t("exp.col_front"))
      .replace("{back}", t("exp.col_back")));
  }

  const header = rows[0];
  const colIndex = new Map<string, number>();
  const colTitle = new Map<string, string>();
  header.forEach((h, idx) => {
    const col = columnForHeader(h);
    if (col && !colIndex.has(col)) {
      colIndex.set(col, idx);
      colTitle.set(col, h);
    }
  });

  if (!colIndex.has("front") || !colIndex.has("back")) {
    throw new Error(t("exp.err_columns")
      .replace("{front}", t("exp.col_front"))
      .replace("{back}", t("exp.col_back")));
  }

  const cell = (r: string[], col: string): string => {
    const idx = colIndex.get(col);
    return idx === undefined ? "" : (r[idx] ?? "");
  };

  const cards: Card[] = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const front = cell(r, "front").trim();
    const back = cell(r, "back").trim();
    if (!front || !back) {
      skipped++;
      continue;
    }

    const tagsRaw = cell(r, "tags").trim();
    const tags = tagsRaw ? tagsRaw.split(",").map((x) => x.trim()).filter(Boolean) : [];
    const scenario = cell(r, "scenario").trim() || undefined;

    const rememberCount = num(cell(r, "remember")) ?? 0;
    const totalReviews = num(cell(r, "total"));
    const forgetCount = num(cell(r, "forget"));

    const now = Date.now() + i;
    const id = now.toString(36) + Math.random().toString(36).slice(2, 8);

    const readDate = (col: string): number | undefined => {
      const raw = cell(r, col).trim();
      if (raw === "" || raw === "—" || raw === "-") return undefined;
      try {
        return parseImportDate(raw);
      } catch {
        throw new Error(t("exp.err_date")
          .replace("{row}", String(i + 1))
          .replace("{col}", colTitle.get(col) ?? t("exp." + (col === "last_review" ? "col_last_review" : col === "review" ? "col_review" : "col_created"))));
      }
    };

    const createdAt = readDate("created") ?? now;
    const reviewAt = readDate("review") ?? now;
    const lastReviewAt = readDate("last_review");
    const lastReviewResult = resultAliases.get(cell(r, "last_result").trim().toLowerCase());

    const card: Card = {
      id,
      front,
      back,
      tags,
      ...(scenario !== undefined && { scenario }),
      createdAt,
      reviewAt,
      rememberCount,
      ...(totalReviews !== undefined && { totalReviews }),
      ...(forgetCount !== undefined && { forgetCount }),
      ...(lastReviewAt !== undefined && { lastReviewAt }),
      ...(lastReviewResult !== undefined && { lastReviewResult }),
    };
    cards.push(card);
  }

  return { cards, skipped };
}

export function importCardsFromCsvFile(file: File, t: Translate): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        resolve(importCardsFromCsv(String(e.target?.result ?? ""), t));
      } catch (err) {
        reject(err instanceof Error ? err : new Error(t("settings.import_error")));
      }
    };
    reader.onerror = () => reject(new Error(t("settings.import_error")));
    reader.readAsText(file, "utf-8");
  });
}
