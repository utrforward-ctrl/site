// Диалог «Печать колоды»: распечатка бумажных карточек на листах A4.
// Схема — сетка + двусторонняя печать: за страницей «фронты» идёт страница
// «тылы» с теми же ячейками, но строки в обратном порядке, чтобы при
// перевороте листа по короткой кромке каждый ответ оказался за своим
// вопросом. Один шрифт на всю колоду (зависит от плотности сетки),
// длинные карточки обрезаются границей ячейки. Превью и печать — один
// и тот же HTML в iframe (print печатает только содержимое iframe).
import { useMemo, useRef, useState } from "react";
import { Printer, X } from "lucide-react";
import { useAuth } from "@clerk/react";
import { useDemoMode } from "@/App";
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

// Сообщение об исчерпании бесплатного лимита распечаток (21 язык сайта).
const PRINT_LIMIT_NOTICE: Record<string, string> = {
  ru: "Лимит распечаток исчерпан. Печать без ограничений — в платной версии.",
  en: "Print limit reached. Unlimited printing is available in the paid plan.",
  es: "Has alcanzado el límite de impresiones. La impresión ilimitada está disponible en el plan de pago.",
  pt: "Limite de impressões atingido. A impressão ilimitada está disponível no plano pago.",
  de: "Drucklimit erreicht. Unbegrenztes Drucken ist im Bezahlplan verfügbar.",
  fr: "Limite d'impression atteinte. L'impression illimitée est disponible dans l'offre payante.",
  ja: "印刷の上限に達しました。無制限の印刷は有料プランでご利用いただけます。",
  tr: "Baskı sınırına ulaşıldı. Sınırsız baskı ücretli planda mevcuttur.",
  ko: "인쇄 한도에 도달했습니다. 무제한 인쇄는 유료 플랜에서 이용할 수 있습니다.",
  hi: "प्रिंट सीमा पूरी हो गई है। असीमित प्रिंटिंग सशुल्क प्लान में उपलब्ध है।",
  it: "Limite di stampe raggiunto. La stampa illimitata è disponibile nel piano a pagamento.",
  pl: "Osiągnięto limit wydruków. Nieograniczony druk jest dostępny w planie płatnym.",
  uk: "Ліміт роздруківок вичерпано. Необмежений друк — у платному тарифі.",
  nl: "Printlimiet bereikt. Onbeperkt printen is beschikbaar in het betaalde abonnement.",
  ro: "Limita de imprimări a fost atinsă. Tipărirea nelimitată este disponibilă în planul plătit.",
  ar: "لقد بلغت حد الطباعة. الطباعة غير المحدودة متاحة في الخطة المدفوعة.",
  sh: "Dostigli ste limit štampanja. Neograničeno štampanje je dostupno u plaćenom planu.",
  el: "Εφτάσατε το όριο εκτύπωσης. Η απεριόριστη εκτύπωση είναι διαθέσιμη στο πληρωμένο πακέτο.",
  cs: "Dosažen limit tisků. Neomezený tisk je k dispozici v placeném tarifu.",
  sv: "Utskriftsgränsen har uppnåtts. Obegränsad utskrift finns i betalplanen.",
  hu: "Elérte a nyomtatási limitet. Korlátlan nyomtatás a fizetős csomagban érhető el.",
};

// Сообщение, когда бесплатному плану недоступен сервер (оффлайн) — печать закрыта.
const PRINT_OFFLINE_NOTICE: Record<string, string> = {
  ru: "Нет связи с сервером. Печать станет доступна, когда вернётся интернет.",
  en: "No connection to the server. Printing will be available when the internet is back.",
  es: "Sin conexión con el servidor. La impresión estará disponible cuando vuelva el internet.",
  pt: "Sem conexão com o servidor. A impressão ficará disponível quando a internet voltar.",
  de: "Keine Verbindung zum Server. Das Drucken ist verfügbar, sobald das Internet wieder da ist.",
  fr: "Pas de connexion au serveur. L'impression sera disponible dès le retour d'internet.",
  ja: "サーバーに接続できません。インターネットが戻ると印刷できます。",
  tr: "Sunucu bağlantısı yok. İnternet geri geldiğinde yazdırma kullanılabilir olacak.",
  ko: "서버에 연결할 수 없습니다. 인터넷이 복구되면 인쇄할 수 있습니다.",
  hi: "सर्वर से कनेक्शन नहीं है। इंटरनेट वापस आने पर प्रिंटिंग उपलब्ध होगी।",
  it: "Nessuna connessione al server. La stampa sarà disponibile quando tornerà internet.",
  pl: "Brak połączenia z serwerem. Drukowanie będzie dostępne po powrocie internetu.",
  uk: "Немає зв'язку з сервером. Друк стане доступним, коли повернеться інтернет.",
  nl: "Geen verbinding met de server. Printen wordt beschikbaar zodra het internet terug is.",
  ro: "Fără conexiune la server. Tipărirea va fi disponibilă când revine internetul.",
  ar: "لا يوجد اتصال بالخادم. ستتوفر الطباعة عند عودة الإنترنت.",
  sh: "Nema veze sa serverom. Štampanje će biti dostupno kada se internet vrati.",
  el: "Δεν υπάρχει σύνδεση με τον διακομιστή. Η εκτύπωση θα είναι διαθέσιμη όταν επιστρέψει το διαδίκτυο.",
  cs: "Žádné spojení se serverem. Tisk bude k dispozici, jakmile se vrátí internet.",
  sv: "Ingen anslutning till servern. Utskrift blir tillgänglig när internet är tillbaka.",
  hu: "Nincs kapcsolat a szerverrel. A nyomtatás elérhető lesz, amikor visszatér az internet.",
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
  const { t, lang } = useT();
  const { getToken } = useAuth();
  const { cards, plan } = useCards();
  const { demo } = useDemoMode();
  const [printBlocked, setPrintBlocked] = useState(false);
  const [printOffline, setPrintOffline] = useState(false);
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

  // Печать с серверной квотой: демо и pro — свободно; бесплатный план —
  // только после явного разрешения сервера (оффлайн печать закрыта, чтобы
  // лимит нельзя было обойти отключением интернета).
  const handlePrint = async () => {
    if (!demo && plan?.plan !== "pro") {
      let verdict: "ok" | "denied" | "offline" = "offline";
      try {
        const token = await getToken();
        const res = await fetch("/api/print-job", {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          verdict = "ok";
        } else if (res.status === 403) {
          const data = await res.json().catch(() => null);
          if (data && data.code === "PRINT_LIMIT") verdict = "denied";
        }
      } catch {
        // сеть недоступна — остаёмся на "offline"
      }
      if (verdict === "denied") {
        setPrintBlocked(true);
        setPrintOffline(false);
        return;
      }
      if (verdict === "offline") {
        setPrintOffline(true);
        setPrintBlocked(false);
        return;
      }
      setPrintBlocked(false);
      setPrintOffline(false);
    }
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
        {printBlocked && (
          <p className="text-xs text-destructive" data-testid="print-limit-notice">
            {PRINT_LIMIT_NOTICE[lang] ?? PRINT_LIMIT_NOTICE.en}
          </p>
        )}
        {printOffline && (
          <p className="text-xs text-destructive" data-testid="print-offline-notice">
            {PRINT_OFFLINE_NOTICE[lang] ?? PRINT_OFFLINE_NOTICE.en}
          </p>
        )}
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
