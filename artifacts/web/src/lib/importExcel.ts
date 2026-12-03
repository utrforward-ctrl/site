import * as XLSX from "xlsx";
import type { Card } from "@/lib/srs";
import { parseImportDate } from "./importDate";

const COL_FRONT = "Вопрос (лицевая сторона)";
const COL_BACK = "Ответ (обратная сторона)";
const COL_TAGS = "Теги";
const COL_SCENARIO = "Сценарий";
const COL_REMEMBER = "Успешных повторений";
const COL_TOTAL = "Общее количество решений карточки";
const COL_FORGET = "Количество не помню";
const COL_CREATED = "Дата создания";
const COL_REVIEW = "Следующее повторение";
const COL_LAST_REVIEW = "Последнее повторение";
const RESULT_VALUES: Record<string, Card["lastReviewResult"]> = {
  "помню": "remember", "не помню": "forget", "вручную": "manual",
  remember: "remember", forget: "forget", manual: "manual",
};

function normalizeKey(key: string): string {
  return key.replace(/\s*\((обязательно|опционально)\)/g, "").trim();
}

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[normalizeKey(key)] = value;
  }
  return result;
}

type HyperlinkRow = Map<string, string>;

function extractHyperlinks(ws: XLSX.WorkSheet): Map<number, HyperlinkRow> {
  const result = new Map<number, HyperlinkRow>();
  if (!ws["!ref"]) return result;

  const range = XLSX.utils.decode_range(ws["!ref"]);

  const colIndexByName = new Map<string, number>();
  for (let c = range.s.c; c <= range.e.c; c++) {
    const cellRef = XLSX.utils.encode_cell({ r: range.s.r, c });
    const cell = ws[cellRef];
    if (cell?.v) {
      colIndexByName.set(normalizeKey(String(cell.v)), c);
    }
  }

  for (let r = range.s.r + 1; r <= range.e.r; r++) {
    const dataRowIndex = r - range.s.r - 1;
    for (const [colName, colIdx] of colIndexByName) {
      const cellRef = XLSX.utils.encode_cell({ r, c: colIdx });
      const cell = ws[cellRef];
      const target = (cell as { l?: { Target?: string } } | undefined)?.l?.Target;
      if (target) {
        if (!result.has(dataRowIndex)) result.set(dataRowIndex, new Map());
        result.get(dataRowIndex)!.set(colName, target);
      }
    }
  }

  return result;
}

function appendUrl(text: string, url: string | undefined): string {
  if (!url) return text;
  if (text.includes(url)) return text;
  return `${text} ${url}`;
}

export type ImportResult = {
  cards: Card[];
  skipped: number;
};

export function importCardsFromExcel(file: File): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
        const rows = rawRows.map(normalizeRow);
        const hyperlinks = extractHyperlinks(ws);
        const date1904 = !!wb.Workbook?.WBProps?.date1904;

        const cards: Card[] = [];
        let skipped = 0;

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const rowLinks = hyperlinks.get(i);

          const front = appendUrl(
            String(row[COL_FRONT] ?? "").trim(),
            rowLinks?.get(COL_FRONT)
          );
          const back = appendUrl(
            String(row[COL_BACK] ?? "").trim(),
            rowLinks?.get(COL_BACK)
          );

          if (!front || !back) {
            skipped++;
            continue;
          }

          const tagsRaw = String(row[COL_TAGS] ?? "").trim();
          const tags = tagsRaw
            ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean)
            : [];

          const scenario = String(row[COL_SCENARIO] ?? "").trim() || undefined;

          const rememberCount =
            typeof row[COL_REMEMBER] === "number"
              ? Math.max(0, Math.floor(row[COL_REMEMBER] as number))
              : 0;

          const totalReviews =
            typeof row[COL_TOTAL] === "number"
              ? Math.max(0, Math.floor(row[COL_TOTAL] as number))
              : undefined;

          const forgetCount =
            typeof row[COL_FORGET] === "number"
              ? Math.max(0, Math.floor(row[COL_FORGET] as number))
              : undefined;

          const now = Date.now() + i;
          const id =
            now.toString(36) + Math.random().toString(36).slice(2, 8);

          const readDate = (column: string) => {
            try {
              return parseImportDate(row[column], date1904);
            } catch {
              const sourceRow = rawRows[i].__rowNum__;
              const rowNumber = typeof sourceRow === "number" ? sourceRow + 1 : i + 2;
              throw new Error(`Строка ${rowNumber}, колонка «${column}»: не удалось прочитать дату. Используйте ДД.ММ.ГГГГ или ДД.ММ.ГГГГ, ЧЧ:ММ.`);
            }
          };
          const createdAt = readDate(COL_CREATED) ?? now;
          const reviewAt = readDate(COL_REVIEW) ?? now;
          const lastReviewAt = readDate(COL_LAST_REVIEW);
          const lastReviewResult = RESULT_VALUES[String(row["Последний результат"] ?? "").trim().toLowerCase()];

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

        resolve({ cards, skipped });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}
