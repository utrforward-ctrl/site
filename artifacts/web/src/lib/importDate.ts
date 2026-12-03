import * as XLSX from "xlsx";

/** Empty cells are optional; a populated, unreadable date must never become today. */
export function parseImportDate(value: unknown, date1904 = false): number | undefined {
  if (value == null) return undefined;
  if (value instanceof Date) {
    if (Number.isFinite(value.getTime())) return value.getTime();
    throw new Error("Некорректная дата");
  }
  if (typeof value === "string") {
    const text = value.replace(/[\u00a0\u202f]/g, " ").trim();
    if (text === "" || text === "—" || text === "-") return undefined;
    // The app exports local Russian dates, not month-first US dates.
    const local = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (local) {
      return localTimestamp(+local[3], +local[2], +local[1], +(local[4] ?? 0), +(local[5] ?? 0), +(local[6] ?? 0));
    }
    const isoLocal = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (isoLocal) {
      return localTimestamp(+isoLocal[1], +isoLocal[2], +isoLocal[3], +(isoLocal[4] ?? 0), +(isoLocal[5] ?? 0), +(isoLocal[6] ?? 0));
    }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(text)) {
      const ms = Date.parse(text);
      if (Number.isFinite(ms)) {
        // Date.parse alone silently accepts February 30 in some engines.
        const [year, month, day] = text.slice(0, 10).split("-").map(Number);
        localTimestamp(year, month, day, 0, 0, 0);
        return ms;
      }
    }
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const parts = XLSX.SSF.parse_date_code(value, { date1904 });
    if (parts && parts.y >= 1900) {
      return localTimestamp(parts.y, parts.m, parts.d, parts.H, parts.M, parts.S);
    }
  }
  throw new Error("Некорректная дата");
}

function localTimestamp(year: number, month: number, day: number, hour: number, minute: number, second: number): number {
  const date = new Date(year, month - 1, day, hour, minute, second);
  if (
    year < 1900 || date.getFullYear() !== year || date.getMonth() !== month - 1 ||
    date.getDate() !== day || hour < 0 || hour > 23 ||
    minute < 0 || minute > 59 || second < 0 || second > 59 ||
    !Number.isFinite(date.getTime())
  ) throw new Error("Некорректная дата");
  return date.getTime();
}
