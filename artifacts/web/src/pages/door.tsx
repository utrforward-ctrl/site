import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LANGUAGES, type Language } from "@/lib/i18n";

// Приветствие, фраза «выбери свой родной язык» и кнопка продолжения
// для каждого из 21 языка (проверено носителями/справочниками).
const DOOR_TEXT: Record<Language, { hello: string; msg: string; cta: string }> = {
  es: { hello: "¡Hola", msg: "Elige tu lengua materna", cta: "Continuar" },
  en: { hello: "Hello", msg: "Choose your native language", cta: "Continue" },
  pt: { hello: "Olá", msg: "Escolha seu idioma nativo", cta: "Continuar" },
  de: { hello: "Hallo", msg: "Wähle deine Muttersprache", cta: "Weiter" },
  fr: { hello: "Bonjour", msg: "Choisissez votre langue maternelle", cta: "Continuer" },
  ja: { hello: "こんにちは", msg: "母国語を選択してください", cta: "次へ" },
  tr: { hello: "Merhaba", msg: "Ana dilinizi seçin", cta: "Devam et" },
  ko: { hello: "안녕하세요", msg: "모국어를 선택하세요", cta: "계속하기" },
  hi: { hello: "नमस्ते", msg: "अपनी मातृभाषा चुनें", cta: "जारी रखें" },
  it: { hello: "Ciao", msg: "Scegli la tua lingua madre", cta: "Continua" },
  pl: { hello: "Cześć", msg: "Wybierz swój język ojczysty", cta: "Dalej" },
  uk: { hello: "Привіт", msg: "Оберіть свою рідну мову", cta: "Продовжити" },
  nl: { hello: "Hallo", msg: "Kies je moedertaal", cta: "Doorgaan" },
  ro: { hello: "Salut", msg: "Alege limba ta maternă", cta: "Continuă" },
  ru: { hello: "Привет", msg: "Выберите свой родной язык", cta: "Продолжить" },
  ar: { hello: "مرحبًا", msg: "اختر لغتك الأم", cta: "متابعة" },
  sh: { hello: "Zdravo", msg: "Izaberite svoj maternji jezik", cta: "Nastavi" },
  el: { hello: "Γεια σου", msg: "Επιλέξτε τη μητρική σας γλώσσα", cta: "Συνέχεια" },
  cs: { hello: "Ahoj", msg: "Vyberte svůj mateřský jazyk", cta: "Pokračovat" },
  sv: { hello: "Hej", msg: "Välj ditt modersmål", cta: "Fortsätt" },
  hu: { hello: "Szia", msg: "Válaszd ki az anyanyelvedet", cta: "Tovább" },
};

const DOOR_CSS = `
.door-root{position:fixed;inset:0;z-index:100;overflow:auto;user-select:none;-webkit-user-select:none;background:radial-gradient(ellipse at 19% 70%,#10303670,transparent 43%),#0c1219;color:#f6f7fa;font:500 16px Inter,Arial,sans-serif;color-scheme:dark}
.door-page{width:min(87%,1310px);margin:auto;min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}
.door-header,.door-header div,.door-main,.door-grid button,.door-next{display:flex;align-items:center}
.door-header{justify-content:space-between;padding-top:clamp(22px,5vh,65px)}
.door-brand{gap:11px;font-size:clamp(22px,2vw,32px);font-weight:695;letter-spacing:-.054em}
.door-brand svg{width:1.48em;color:#62e8d7}
.door-count{gap:9px;font-size:15px;letter-spacing:-.015em;color:#b5c1ca}
.door-count svg{width:20px}
.door-main{justify-content:space-between;flex:1;padding:5vh 0 8vh}
.door-welcome{width:44%;min-width:0;position:relative}
.door-h1{font-size:clamp(70px,min(8.45vw,13vh),130px);font-weight:640;line-height:1.13;letter-spacing:-.063em;margin:0 0 0 -.055em;display:flex;align-items:center;height:1.15em}
.door-hi{display:block;white-space:nowrap;transform-origin:left center}
.door-h1 em{color:#62e8d7;font-style:normal}
.door-prompt{font-size:clamp(19px,1.9vw,30px);letter-spacing:-.038em;line-height:1.3;color:#c1cbd4;margin:10px 0 0;font-weight:440;min-height:2.6em;text-align:left;text-wrap:balance}
.door-art{display:block;mix-blend-mode:screen;width:min(96%,53vh);margin:1vh 0 -1vh -4%;animation:door-float 7s ease-in-out infinite;pointer-events:none}
.door-selector{width:51%;animation:door-rise .55s ease-out}
.door-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(7px,1.35vh,16px) clamp(8px,1vw,16px)}
.door-grid button,.door-next{font:inherit;letter-spacing:-.022em;border-radius:15px;cursor:pointer;transition:background .2s,border-color .2s,transform .2s,color .2s;-webkit-tap-highlight-color:transparent}
.door-grid button{color:#f1f3f6;background:#161e27;border:1px solid #2a353f;justify-content:space-between;gap:4px;height:clamp(42px,7.15vh,77px);padding:0 clamp(10px,1.3vw,22px);font-size:clamp(14px,1.22vw,19px);position:relative}
.door-grid button b{font-weight:535}
.door-grid button[lang=sh]{font-size:clamp(12px,1.07vw,17px)}
.door-grid button[lang=ar]{font-size:clamp(11px,1.15vw,18px)}
.door-grid button small{font:500 11px/1.1 Inter,Arial,sans-serif;color:#92a2b3;letter-spacing:.065em}
.door-grid button[aria-pressed=true]{border-color:#62e8d7;background:#123736;color:#62e8d7}
.door-grid button[aria-pressed=true] small{visibility:hidden}
.door-grid button[aria-pressed=true]:after{content:"";position:absolute;top:50%;right:clamp(12px,1.45vw,24px);width:11px;height:6px;border:solid currentColor;border-width:0 0 2px 2px;transform:translateY(-75%) rotate(-45deg);border-radius:1px}
.door-next{margin-top:clamp(14px,2.8vh,28px);background:#62e8d7;height:clamp(46px,7.45vh,78px);color:#052822;justify-content:center;gap:12px;border:0;font-weight:660;font-size:clamp(17px,1.32vw,21px);width:100%}
.door-next svg{width:21px;transition:transform .2s}
@media(hover:hover){.door-grid button:hover{background:#1e333b;border-color:#539690;transform:translateY(-2px)}.door-next:hover{background:#8ff5e7}.door-next:hover svg{transform:translateX(4px)}}
.door-grid button:focus-visible,.door-next:focus-visible{outline:3px solid white;outline-offset:3px}
.door-grid button:active,.door-next:active{transform:scale(.97)}
@keyframes door-float{50%{transform:translateY(-2.5%)}}
@keyframes door-rise{from{opacity:0;transform:translateY(12px)}}
@media(max-width:1100px){.door-page{width:92%}.door-selector{width:55%}.door-grid button{padding:0 9px;gap:7px}.door-welcome{width:41%}}
@media(max-width:900px) and (orientation:landscape){.door-selector{width:59%}.door-welcome{width:38%}.door-grid button{font-size:12px;min-width:0;padding:0 6px;gap:5px;height:8vh;border-radius:9px}.door-grid button[lang=sh]{font-size:10px}.door-next{height:9vh;min-height:30px;margin-top:2vh;font-size:14px}.door-header{padding-top:3vh}.door-main{padding:3vh 0}.door-grid{gap:1.2vh}.door-h1{font-size:10vh}.door-prompt{font-size:16px}.door-art{width:min(90%,48vh)}}
@media(max-width:720px) and (orientation:portrait),(max-width:1000px) and (orientation:portrait),(max-width:600px){
.door-page{width:91%;max-width:590px}.door-header{padding-top:2.6dvh}.door-brand{font-size:21px;gap:6px}.door-count{font-size:13px;gap:5px}.door-count svg{width:16px}
.door-main{flex-direction:column;justify-content:center;padding:2.4dvh 0;gap:1.7dvh}
.door-welcome,.door-selector{width:100%}.door-welcome{padding:1dvh 0}
.door-h1{font-size:clamp(38px,min(13vw,7.2dvh),73px);width:62%}
.door-prompt{font-size:clamp(15px,4.25vw,22px);width:62%;margin-top:6px}
.door-art{width:min(39%,22dvh);position:absolute;top:0;right:-2%;margin:0}
.door-grid{gap:clamp(5px,1dvh,12px) 1.8vw}
.door-grid button{flex-direction:column;justify-content:center;gap:4px;border-radius:12px;padding:0 2px;height:clamp(45px,7.46dvh,88px);font-size:clamp(12px,3.5vw,18px)}
.door-grid button[lang=sh]{font-size:clamp(10px,3vw,16px)}
.door-grid button[lang=ar]{font-size:clamp(10px,3.2vw,17px)}
.door-next{height:clamp(42px,6.7dvh,66px);margin-top:1.8dvh;border-radius:13px}
}
@media(prefers-reduced-motion:reduce){.door-root *{animation:none!important;transition:none!important}}
@media(max-height:625px) and (orientation:portrait){.door-main{padding:1vh 0;gap:1vh}.door-welcome{padding:0}.door-grid button{height:7.32dvh}.door-grid{row-gap:.8vh}.door-prompt{font-size:14px}}
@media(max-width:1000px) and (orientation:portrait),(max-width:600px){
.door-grid button{justify-content:center;gap:5px}
.door-grid button small{font-size:10px}
.door-grid button[aria-pressed=true]:after{top:calc(50% + 11px);right:50%;transform:translate(50%,-80%) rotate(-45deg);width:9px;height:5px}
}
@media(min-width:601px) and (max-width:960px) and (orientation:landscape){
.door-grid button small{font-size:9px}.door-grid button[lang=sh]{letter-spacing:-.05em}
.door-grid button[lang=ar]{letter-spacing:0}
}
`;

// Начальный язык: сохранённый → язык браузера → английский.
function initialLang(): Language {
  try {
    const saved = localStorage.getItem("uchebnoe_lang");
    if (saved && LANGUAGES.some((l) => l.code === saved)) return saved as Language;
  } catch {}
  const nav = (navigator.language || "en").split("-")[0].toLowerCase();
  if (LANGUAGES.some((l) => l.code === nav)) return nav as Language;
  return "en";
}

// Страница-дверь (дизайн «LingHammer Modern2»): слева — приветствие
// и фраза «выбери свой родной язык» на языке выбранной кнопки, справа —
// сетка 3×7 из 21 языка (порядок как в самом первом варианте двери) и
// кнопка продолжения. Наведение/фокус показывает язык, клик выбирает.
export default function DoorPage({ onChoose }: { onChoose: (l: Language) => void }) {
  const [sel, setSel] = useState<Language>(initialLang);
  const [hover, setHover] = useState<Language | null>(null);
  const shown = hover ?? sel;
  const hiRef = useRef<HTMLSpanElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const fit = () => {
    const hi = hiRef.current;
    if (!hi || !hi.parentElement) return;
    hi.style.transform = "scale(" + Math.min(1, hi.parentElement.clientWidth / hi.offsetWidth) + ")";
  };
  useLayoutEffect(fit, [shown]);
  useEffect(() => {
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  useEffect(() => {
    const hi = hiRef.current;
    if (hi && hi.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hi.animate([{ opacity: 0.42, translate: "0 5px" }, { opacity: 1, translate: "0 0" }], { duration: 190 });
    }
  }, [shown]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const jump = ({ ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key];
    if (!jump) return;
    e.preventDefault();
    const btns = gridRef.current ? gridRef.current.querySelectorAll("button") : null;
    if (!btns) return;
    (btns[(i + 21 + jump) % 21] as HTMLElement).focus();
  };

  const rtl = shown === "ar";
  return (
    <div className="door-root">
      <style>{DOOR_CSS}</style>
      <div className="door-page">
        <header className="door-header">
          <div className="door-brand">
            <svg viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              <rect x={4} y={6} width={30} height={23} rx={6} />
              <path d="M11 14h16M11 20h9M10 34q2 3 6 3h9l7 5v-5q8 0 8-7V16" />
              <circle cx={32} cy={28} r={9} fill="currentColor" stroke="#0c1219" />
              <path d="m28.5 28 2.4 2.5 4.7-5" stroke="#0c1219" strokeWidth={2} />
            </svg>
            LingHammer
          </div>
          <div className="door-count">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
              <circle cx={12} cy={12} r={10} />
              <ellipse cx={12} cy={12} rx={4.5} ry={10} />
              <path d="M2 12h20" />
            </svg>
            21 languages
          </div>
        </header>
        <main className="door-main">
          <section className="door-welcome">
            <h1 className="door-h1">
              <span ref={hiRef} className="door-hi" lang={shown} dir={rtl ? "rtl" : "ltr"}>
                {DOOR_TEXT[shown].hello}
                <em>!</em>
              </span>
            </h1>
            <p className="door-prompt" lang={shown} dir={rtl ? "rtl" : "ltr"}>
              {DOOR_TEXT[shown].msg}
            </p>
            <img
              className="door-art" fetchPriority="high" loading="eager"
              src="/door-art.webp"
              alt=""
              draggable={false}
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </section>
          <section className="door-selector" aria-label="Choose your native language">
            <div className="door-grid" ref={gridRef}>
              {LANGUAGES.map((l, i) => (
                <button
                  key={l.code}
                  type="button"
                  lang={l.code}
                  aria-pressed={sel === l.code}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(l.code); }}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(l.code)}
                  onBlur={() => setHover(null)}
                  onClick={() => setSel(l.code)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  <b>{l.native}</b>
                  <small aria-hidden="true">{l.code.toUpperCase()}</small>
                </button>
              ))}
            </div>
            <button type="button" className="door-next" lang={sel} onClick={() => onChoose(sel)}>
              <span>{DOOR_TEXT[sel].cta}</span>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12h16m-7-7 7 7-7 7" />
              </svg>
            </button>
          </section>
        </main>
      </div>
    </div>
  );
}
