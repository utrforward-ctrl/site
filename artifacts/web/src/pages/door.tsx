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

// Центры 21 экрана на фоновой картинке (800×432), в % от сцены,
// измерены по пикселям (видимой части экрана; нижний ряд частично
// закрыт людьми, поэтому его центры выше). Порядок = порядок LANGUAGES.
const SCREENS: Array<[number, number]> = [
  [25.9, 22.2], [35.9, 22.2], [45.8, 22.2], [55.4, 22.2], [65.1, 22.2], [74.8, 22.2], [85.1, 22.2],
  [25.9, 36.0], [35.9, 36.0], [45.8, 36.0], [55.4, 36.0], [65.8, 36.0], [75.5, 36.0], [85.8, 36.0],
  [25.9, 48.8], [35.9, 49.0], [45.8, 49.2], [55.4, 49.4], [65.1, 49.2], [74.8, 49.3], [85.1, 49.2],
];

const DOOR_CSS = `
.door-wrap { position: fixed; inset: 0; z-index: 100; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #140d05; }
.door-scene { position: relative; width: min(100vw, 185.2vh); aspect-ratio: 800 / 432; container-type: size; }
.door-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; user-select: none; }
.door-btn { position: absolute; transform: translate(-50%, -50%); width: 11%; height: 15%; display: flex; align-items: center; justify-content: center; padding: 0; background: transparent; border: 0; cursor: pointer; font-family: inherit; }
.door-btn::before { content: ""; position: absolute; inset: -14%; border-radius: 999px; background: radial-gradient(closest-side, rgba(255, 216, 130, 0.8), rgba(255, 216, 130, 0)); opacity: 0; transition: opacity 0.18s ease; pointer-events: none; }
.door-btn:hover::before, .door-btn:focus-visible::before { opacity: 1; }
.door-btn:focus { outline: none; }
.door-btn:focus-visible { outline: 2px solid rgba(255, 216, 130, 0.9); outline-offset: 3px; border-radius: 6px; }
.door-label { position: relative; color: #2b1a04; font-size: clamp(7px, 1.5cqw, 21px); font-weight: 700; line-height: 1.15; text-shadow: 0 1px 4px rgba(255, 236, 190, 0.6); }
.door-btn.door-long .door-label { font-size: clamp(6px, 1.18cqw, 17px); }
.door-floor { position: absolute; left: 5%; right: 5%; top: 77%; display: flex; flex-wrap: wrap; justify-content: center; column-gap: 2.4cqw; row-gap: 0.5cqh; transform: perspective(26cqw) rotateX(44deg); transform-origin: 50% 0; pointer-events: none; }
.door-floor span { color: var(--primary); font-size: clamp(9px, 1.35cqw, 19px); font-weight: 600; line-height: 1.3; white-space: nowrap; text-shadow: 0 1px 5px rgba(30, 20, 8, 0.45); }
@media (max-aspect-ratio: 1/1) { .door-scene { width: 100vw; } }
`;

// Страница-дверь: показывается при первом заходе на сайт.
// Фон — зал с 21 «ламповым» экраном; каждый экран — кнопка выбора языка
// (при наведении экран светится ярче). На полу в перспективе — фразы
// «выбери свой родной язык» на всех 21 языках.
export default function DoorPage({ onChoose }: { onChoose: (l: Language) => void }) {
  return (
    <div className="door-wrap">
      <style>{DOOR_CSS}</style>
      <div className="door-scene">
        <img className="door-bg" src="/door.jpg" alt="" draggable={false} />
        {LANGUAGES.map((l, i) => (
          <button
            key={l.code}
            type="button"
            className={"door-btn" + (l.native.length >= 13 ? " door-long" : "")}
            style={{ left: SCREENS[i][0] + "%", top: SCREENS[i][1] + "%" }}
            onClick={() => onChoose(l.code)}
            aria-label={l.native}
          >
            <span className="door-label">{l.native}</span>
          </button>
        ))}
        <div className="door-floor">
          {LANGUAGES.map((l) => (
            <span key={l.code} dir={l.code === "ar" ? "rtl" : undefined}>
              {DOOR_PHRASES[l.code]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
