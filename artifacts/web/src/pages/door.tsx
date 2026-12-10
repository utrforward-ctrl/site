import type { CSSProperties } from "react";
import { LANGUAGES, type Language } from "@/lib/i18n";

// Фразы «выбери свой родной язык» — по одной на каждый из 21 языка.
const DOOR_PHRASES: Record<Language, string> = {
  es: "Elige tu lengua materna",
  en: "Choose your native language",
  pt: "Escolha seu idioma nativo",
  de: "Wähle deine Muttersprache",
  fr: "Choisissez votre langue maternelle",
  ja: "母国語を選択してください",
  tr: "Ana dilinizi seçin",
  ko: "모국어를 선택하세요",
  hi: "अपनी मातृभाषा चुनें",
  it: "Scegli la tua lingua madre",
  pl: "Wybierz swój język ojczysty",
  uk: "Оберіть свою рідну мову",
  nl: "Kies je moedertaal",
  ro: "Alege limba ta maternă",
  ru: "Выберите свой родной язык",
  ar: "اختر لغتك الأم",
  sh: "Izaberite svoj maternji jezik",
  el: "Επιλέξτε τη μητρική σας γλώσσα",
  cs: "Vyberte svůj mateřský jazyk",
  sv: "Välj ditt modersmål",
  hu: "Válaszd ki az anyanyelvedet",
};

// Хаотичная раскладка фраз вокруг блока кнопок (координаты в долях окна).
// teal: true — бирюзовый, false — бежевый; соседние по пространству не совпадают.
type Spot = { code: Language; style: CSSProperties; teal: boolean; side?: boolean };

const PHRASE_SPOTS: Spot[] = [
  // верхняя полоса
  { code: "es", teal: true,  style: { left: "2%", top: "1.5vh" } },
  { code: "ja", teal: false, style: { left: "21%", top: "4.6vh" } },
  { code: "it", teal: true,  style: { left: "39%", top: "1.2vh" } },
  { code: "pl", teal: false, style: { left: "57%", top: "5vh" } },
  { code: "tr", teal: true,  style: { left: "75%", top: "1.6vh" } },
  { code: "ko", teal: false, style: { right: "2%", top: "4.2vh" } },
  // нижняя полоса
  { code: "de", teal: false, style: { left: "3%", bottom: "4.4vh" } },
  { code: "fr", teal: true,  style: { left: "22%", bottom: "1.3vh" } },
  { code: "pt", teal: false, style: { left: "41%", bottom: "4.9vh" } },
  { code: "hi", teal: true,  style: { left: "60%", bottom: "1.5vh" } },
  { code: "sv", teal: false, style: { left: "78%", bottom: "4.6vh" } },
  { code: "cs", teal: true,  style: { right: "2.5%", bottom: "1.4vh" } },
  // левая полоса
  { code: "nl", teal: true,  side: true, style: { left: "1.5%", top: "17%", maxWidth: "10vw" } },
  { code: "el", teal: false, side: true, style: { left: "2.6%", top: "34%", maxWidth: "10vw" } },
  { code: "ro", teal: true,  side: true, style: { left: "1%", top: "52%", maxWidth: "10vw" } },
  { code: "uk", teal: false, side: true, style: { left: "2.3%", top: "69%", maxWidth: "10vw" } },
  { code: "hu", teal: true,  side: true, style: { left: "1.2%", top: "86%", maxWidth: "10vw" } },
  // правая полоса
  { code: "ar", teal: false, side: true, style: { right: "1%", top: "20%", maxWidth: "10vw" } },
  { code: "sh", teal: true,  side: true, style: { right: "2.4%", top: "42%", maxWidth: "10vw" } },
  { code: "ru", teal: false, side: true, style: { right: "1.2%", top: "63%", maxWidth: "10vw" } },
  { code: "en", teal: true,  side: true, style: { right: "2%", top: "82%", maxWidth: "10vw" } },
];

const DOOR_CSS = `
.door-phrase { position: absolute; font-size: clamp(11px, 1.9vh, 20px); font-weight: 500; line-height: 1.35; }
.door-block { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); height: min(84vh, 56.9vw); aspect-ratio: 1.618; container-type: size; }
.door-grid { display: grid; grid-template-columns: repeat(7, 1fr); grid-template-rows: repeat(3, 1fr); gap: 1.1%; width: 100%; height: 100%; }
.door-btn { display: flex; align-items: center; justify-content: center; text-align: center; border: 1px solid currentColor; border-radius: clamp(8px, 1.4vh, 16px); background: transparent; cursor: pointer; padding: 2% 4%; line-height: 1.2; font-weight: 600; font-family: inherit; transition: background 0.15s ease, transform 0.15s ease; }
.door-btn:hover { background: color-mix(in srgb, currentColor 14%, transparent); transform: translateY(-2px); }
.door-btn .door-label { font-size: min(2.4vh, 2.05cqw); }
.door-btn.door-long .door-label { font-size: min(1.75vh, 1.42cqw); }
@media (max-aspect-ratio: 1/1) {
  .door-block { height: auto; width: 92vw; }
  .door-side { display: none; }
}
`;

// Страница-дверь: показывается при первом заходе на сайт.
// 21 кнопка (3 ряда по 7) в прямоугольнике золотого сечения, вокруг —
// фразы «выбери свой родной язык» на всех 21 языках, бирюзовый и бежевый.
export default function DoorPage({ onChoose }: { onChoose: (l: Language) => void }) {
  return (
    <div className="fixed inset-0 z-[100] bg-background overflow-hidden">
      <style>{DOOR_CSS}</style>
      {PHRASE_SPOTS.map((spot) => (
        <span
          key={spot.code}
          className={"door-phrase" + (spot.side ? " door-side" : "")}
          dir={spot.code === "ar" ? "rtl" : undefined}
          style={{ ...spot.style, color: spot.teal ? "var(--primary)" : "var(--foreground)" }}
        >
          {DOOR_PHRASES[spot.code]}
        </span>
      ))}
      <div className="door-block">
        <div className="door-grid">
          {LANGUAGES.map((l, i) => {
            const row = Math.floor(i / 7);
            const col = i % 7;
            // В шахматном порядке соседние кнопки всегда разного цвета.
            const teal = (row + col) % 2 === 0;
            return (
              <button
                key={l.code}
                type="button"
                className={"door-btn" + (l.native.length >= 13 ? " door-long" : "")}
                style={{ color: teal ? "var(--primary)" : "var(--foreground)" }}
                onClick={() => onChoose(l.code)}
                aria-label={l.native}
              >
                <span className="door-label">{l.native}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
