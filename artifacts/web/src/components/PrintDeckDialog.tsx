// Диалог «Печать колоды»: распечатка бумажных карточек на листах A4.
// Схема — сетка + двусторонняя печать: за страницей «фронты» идёт страница
// «тылы» с теми же ячейками, но строки в обратном порядке, чтобы при
// перевороте листа по короткой кромке каждый ответ оказался за своим
// вопросом. Один шрифт на всю колоду (зависит от плотности сетки),
// длинные карточки обрезаются границей ячейки. Превью и печать — один
// и тот же HTML в iframe (print печатает только содержимое iframe).
import { useMemo, useRef, useState } from "react";
import { Printer, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useCards } from "@/contexts/CardsContext";
import { startOfDay, startOfTomorrow } from "@/lib/srs";
import type { Card } from "@/lib/srs";
import { applyFilters, loadFilters, stripAudio } from "@/lib/customDeckFilters";

// Пресеты сетки: карточек на лист A4 -> колонки × строки, кегль (pt).
const GRID_PRESETS = [
  { perPage: 10, cols: 2, rows: 5, fontPt: 13 },
  { perPage: 12, cols: 3, rows: 4, fontPt: 12 },
  { perPage: 15, cols: 3, rows: 5, fontPt: 11 },
  { perPage: 16, cols: 4, rows: 4, fontPt: 10.5 },
  { perPage: 18, cols: 3, rows: 6, fontPt: 10 },
  { perPage: 20, cols: 4, rows: 5, fontPt: 9.5 },
] as const;

type DeckId = "today" | "overdue" | "custom";

const DECK_LABEL_KEY: Record<DeckId, string> = {
  today: "deck.today",
  overdue: "deck.overdue",
  custom: "cdeck.title",
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// HTML-документ для превью и печати. Листы «фронт»/«тыл» чередуются:
// при автоматической двусторонней печати лист k получает обе стороны,
// при ручной можно напечатать нечётные страницы (фронты), затем чётные (тылы).
function buildPrintHtml(cards: Card[], preset: (typeof GRID_PRESETS)[number]): string {
  const { cols, rows, perPage, fontPt } = preset;
  const sheets = Math.max(1, Math.ceil(cards.length / perPage));
  const pages: string[] = [];

  for (let s = 0; s < sheets; s++) {
    const chunk = cards.slice(s * perPage, (s + 1) * perPage);

    // Страница «фронты»: карточки в обычном порядке (строка за строкой).
    const frontCells: string[] = [];
    for (let i = 0; i < rows * cols; i++) {
      const card = chunk[i];
      frontCells.push(`<div class="cell">${card ? escapeHtml(stripAudio(card.front)) : ""}</div>`);
    }

    // Страница «тылы»: строка r содержит ответы фронта из строки rows-1-r
    // (колонки на месте) — после переворота листа по короткой кромке
    // каждый ответ оказывается ровно за своим вопросом.
    const backCells: string[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const card = chunk[(rows - 1 - r) * cols + c];
        backCells.push(`<div class="cell">${card ? escapeHtml(stripAudio(card.back)) : ""}</div>`);
      }
    }

    const gridStyle = `grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)`;
    pages.push(`<div class="page"><div class="grid" style="${gridStyle}">${frontCells.join("")}</div></div>`);
    pages.push(`<div class="page"><div class="grid" style="${gridStyle}">${backCells.join("")}</div></div>`);
  }

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<style>
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: #000; }
  .page { width: 194mm; height: 281mm; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .grid { width: 100%; height: 100%; display: grid; }
  .cell {
    border: 0.35mm dashed #9a9a9a;
    overflow: hidden;
    display: flex; align-items: center; justify-content: center;
    text-align: center;
    padding: 2.2mm 2.6mm;
    font-size: ${fontPt}pt; line-height: 1.3;
    white-space: pre-wrap; word-break: break-word;
  }
</style>
</head>
<body>
${pages.join("\n")}
</body>
</html>
`;
}

// Превью: iframe с документом шириной в целый лист A4 (794px при 96dpi),
// ужатый CSS-трансформом. Печать печатает документ iframe как есть.
const PREVIEW_W = 794;
const PREVIEW_H = 1123;
const PREVIEW_SCALE = 0.62;

export function PrintDeckDialog({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const { cards } = useCards();
  const [deck, setDeck] = useState<DeckId>("today");
  const [presetIdx, setPresetIdx] = useState(2);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const now = Date.now();
  const sToday = startOfDay(now);
  const sTomorrow = startOfTomorrow(now);

  const decks = useMemo(() => {
    return {
      today: cards.filter(c => c.reviewAt >= sToday && c.reviewAt < sTomorrow),
      overdue: cards.filter(c => c.reviewAt < sToday),
      custom: applyFilters(cards, loadFilters()),
    };
  }, [cards, sToday, sTomorrow]);

  const deckCards = decks[deck];
  const preset = GRID_PRESETS[presetIdx];
  const sheets = Math.max(1, Math.ceil(deckCards.length / preset.perPage));
  const html = useMemo(() => buildPrintHtml(deckCards, preset), [deckCards, preset]);

  const handlePrint = () => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
      data-testid="print-overlay"
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-card p-5 space-y-4 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground tracking-tight">{t("print.title")}</h2>
          <button
            onClick={onClose}
            title={t("print.close")}
            aria-label={t("print.close")}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="print-close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Выбор колоды */}
        <div className="grid grid-cols-3 gap-2">
          {(["today", "overdue", "custom"] as DeckId[]).map(id => {
            const active = deck === id;
            const count = decks[id].length;
            return (
              <button
                key={id}
                onClick={() => setDeck(id)}
                className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:bg-muted/50"
                }`}
                data-testid={`print-deck-${id}`}
              >
                <span className={`block text-sm font-medium truncate ${active ? "text-primary" : "text-foreground"}`}>
                  {t(DECK_LABEL_KEY[id])}
                </span>
                <span className="block text-xs text-muted-foreground mt-0.5">{count}</span>
              </button>
            );
          })}
        </div>

        {deck === "custom" && (
          <p className="text-xs text-muted-foreground -mt-1">{t("print.custom_note")}</p>
        )}

        {/* Ползунок плотности */}
        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">{t("print.per_page")}</span>
            <span className="font-bold text-foreground">{preset.perPage}</span>
          </div>
          <input
            type="range"
            min={0}
            max={GRID_PRESETS.length - 1}
            step={1}
            value={presetIdx}
            onChange={e => setPresetIdx(Number(e.target.value))}
            className="w-full mt-2"
            data-testid="print-density"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground px-0.5">
            {GRID_PRESETS.map(p => <span key={p.perPage}>{p.perPage}</span>)}
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">
            {t("print.summary").replace("{n}", String(deckCards.length)).replace("{m}", String(sheets))}
          </p>
        </div>

        {/* Превью листов */}
        <div className="rounded-xl border border-border bg-muted/30 overflow-auto" style={{ height: 460 }}>
          <div
            style={{
              width: PREVIEW_W * PREVIEW_SCALE,
              height: PREVIEW_H * PREVIEW_SCALE,
              margin: "0 auto",
              overflow: "hidden",
              borderRadius: 6,
              background: "#fff",
            }}
          >
            <iframe
              ref={iframeRef}
              srcDoc={html}
              title={t("print.title")}
              style={{
                width: PREVIEW_W,
                height: PREVIEW_H,
                border: 0,
                transform: `scale(${PREVIEW_SCALE})`,
                transformOrigin: "top left",
              }}
              data-testid="print-preview"
            />
          </div>
        </div>

        {/* Подсказка и кнопка */}
        <p className="text-xs text-muted-foreground leading-relaxed">{t("print.hint")}</p>
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
          >
            {t("print.close")}
          </button>
          <button
            onClick={handlePrint}
            disabled={deckCards.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-default"
            data-testid="print-submit"
          >
            <Printer size={14} />
            {t("print.action")}
          </button>
        </div>

        {deckCards.length === 0 && (
          <p className="text-xs text-destructive -mt-2">{t("print.empty")}</p>
        )}
      </div>
    </div>
  );
}
