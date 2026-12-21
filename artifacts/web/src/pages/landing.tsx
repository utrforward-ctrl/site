import { useLocation, Link } from "wouter";
import { Show } from "@clerk/react";
import { useDemoMode } from "@/App";
import { useT } from "@/lib/i18n";
import { LANDING_TEXT } from "@/lib/landing-text";
import { APP_APK_URL, APP_DOWNLOAD_LABEL } from "@/lib/downloadApp";
import {
  ArrowRight, Sun, AlertCircle, Search, BarChart2, Settings, Plus,
  Layers, Download, ChevronRight, Store, ArrowDownToLine, BookOpen,
} from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");


// Текст лендинга на языке приложения; пока нет перевода — русский.
function useL() {
  const { lang } = useT();
  return (key: string): string => LANDING_TEXT[lang]?.[key] ?? LANDING_TEXT.ru[key] ?? key;
}

// **фрагмент** в строках словаря → <strong> (описание функционала и кнопок).
function Rich({ text }: { text: string }) {
  const parts = text.split("**");
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>
      )}
    </>
  );
}

function NavBar() {
  const [, setLocation] = useLocation();
  const { t, lang } = useT();
  const L = useL();
  return (
    <header className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6 border-b border-white/10 bg-background/80 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <img src={`${basePath}/logo.svg`} alt="logo" className="w-8 h-8" />
        <span className="font-bold text-foreground tracking-tight">{L("brand")}</span>
      </div>
      <nav className="hidden xl:flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <a href="#goals" className="hover:text-foreground transition-colors">{L("nav.link1")}</a>
        <a href="#srs" className="hover:text-foreground transition-colors">{L("nav.link2")}</a>
        <a href="#scenarios" className="hover:text-foreground transition-colors">{L("nav.link3")}</a>
      </nav>
      <div className="flex flex-wrap items-center gap-2 max-w-full [&>*]:max-w-full [overflow-wrap:anywhere]">
        <a
          href={APP_APK_URL}
          title={APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}
          aria-label={APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted/50 transition-colors"
        >
          <ArrowDownToLine size={15} />
          <span className="hidden xl:inline">{APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}</span>
        </a>
        <button
          onClick={() => setLocation("/marketplace")}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted/50 transition-colors"
        >
          <Store size={15} />
          {t("marketplace.button")}
        </button>
        <button
          onClick={() => setLocation("/blog")}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted/50 transition-colors"
        >
          <BookOpen size={15} />
          {L("nav.blog")}
        </button>
        <Show when="signed-in">
          <button
            onClick={() => setLocation("/")}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            {L("nav.open_app")}
          </button>
        </Show>
        <Show when="signed-out">
          <button
            onClick={() => setLocation("/sign-in")}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {L("nav.sign_in")}
          </button>
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            {L("nav.sign_up")}
          </button>
        </Show>
      </div>
    </header>
  );
}

// Мок приложения — один на все языки, на английском.
function AppPreview({ tryLabel, onDemo }: { tryLabel: string; onDemo: () => void }) {
  const todayColor = "#5eead4";
  const overdueColor = "#fbbf24";
  const searchColor = "#818cf8";

  return (
    <div className="relative w-full max-w-3xl mx-auto">
      <div className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Browser chrome */}
        <div className="flex items-center gap-1.5 px-4 py-3 bg-muted/40 border-b border-border">
          <span className="w-3 h-3 rounded-full bg-red-500/70" />
          <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <span className="w-3 h-3 rounded-full bg-green-500/70" />
          <span className="ml-3 text-xs text-muted-foreground font-mono">linghammer.com</span>
        </div>

        <div className="flex" style={{ height: 400 }}>
          {/* ── SIDEBAR ── */}
          <div className="w-64 shrink-0 border-r border-border bg-sidebar flex flex-col">

            {/* Header */}
            <div className="px-4 pt-4 pb-3 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-bold text-sm text-foreground" style={{ letterSpacing: "-0.04em" }}>Cards</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 tracking-wide">Spaced repetition</p>
                </div>
                <div className="w-8 h-8 rounded-2xl flex items-center justify-center" style={{ background: todayColor }}>
                  <Plus size={16} color="#0f1419" />
                </div>
              </div>

              {/* Stats bar */}
              <div className="flex items-stretch bg-card border border-border rounded-2xl overflow-hidden">
                {/* Total */}
                <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
                  <div className="flex items-center gap-1 text-foreground">
                    <Layers size={11} className="text-muted-foreground" />
                    <span className="text-base font-bold" style={{ letterSpacing: "-0.04em" }}>47</span>
                  </div>
                  <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">Total</span>
                </div>
                <div className="w-px bg-border" />
                {/* Today */}
                <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
                  <div className="flex items-center gap-1" style={{ color: todayColor }}>
                    <Sun size={11} />
                    <span className="text-base font-bold" style={{ letterSpacing: "-0.04em" }}>5</span>
                  </div>
                  <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">Today</span>
                </div>
                <div className="w-px bg-border" />
                {/* Overdue */}
                <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
                  <div className="flex items-center gap-1" style={{ color: overdueColor }}>
                    <AlertCircle size={11} />
                    <span className="text-base font-bold" style={{ letterSpacing: "-0.04em" }}>3</span>
                  </div>
                  <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">Overdue</span>
                </div>
              </div>
            </div>

            {/* Nav body */}
            <div className="flex-1 px-3 py-3 flex flex-col gap-2.5 overflow-hidden">

              {/* Search bar */}
              <div className="relative shrink-0">
                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <div className="w-full bg-card border border-border rounded-xl pl-8 pr-3 py-2 text-[11px] text-muted-foreground">
                  Search cards…
                </div>
              </div>

              {/* Section label */}
              <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest px-1 shrink-0">Today&apos;s session</p>

              {/* Deck: Today */}
              <MockDeckBtn icon={<Sun size={16} style={{ color: todayColor }} />} accentColor={todayColor} title="Today" subtitle="For review now" count={5} active />
              {/* Deck: Overdue */}
              <MockDeckBtn icon={<AlertCircle size={16} style={{ color: overdueColor }} />} accentColor={overdueColor} title="Overdue" subtitle="Missed from previous days" count={3} />
              {/* Deck: Search */}
              <MockDeckBtn icon={<Search size={16} style={{ color: searchColor }} />} accentColor={searchColor} title="Search" subtitle="Type your search query" count={0} disabled />
            </div>

            {/* Bottom nav */}
            <div className="px-3 pb-3 pt-2 border-t border-border flex gap-1.5">
              <div className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary/15 text-primary text-[11px] font-medium">
                <BarChart2 size={13} /> Stats
              </div>
              <div className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-muted-foreground text-[11px]">
                <Settings size={13} /> Settings
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-muted-foreground text-[11px]">
                <Download size={13} />
              </div>
            </div>
          </div>

          {/* ── MAIN: Card review ── */}
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8">
            <div className="w-full max-w-xs">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 text-center">Card</p>
              <div className="rounded-2xl border border-border bg-background p-5 text-center shadow-sm">
                <p className="text-lg font-bold text-foreground mb-1" style={{ letterSpacing: "-0.02em" }}>A · apple</p>
                <div className="w-8 h-px bg-border mx-auto my-3" />
                <p className="text-sm text-muted-foreground">ei · la manzana</p>
                <div className="flex gap-2 mt-4 justify-center">
                  <div className="flex-1 max-w-[90px] py-2 rounded-xl border border-border text-[11px] font-semibold text-muted-foreground text-center cursor-default">Forgot</div>
                  <div className="flex-1 max-w-[90px] py-2 rounded-xl text-[11px] font-semibold text-center cursor-default" style={{ background: todayColor, color: "#0f1419" }}>Remember!</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={onDemo}
        className="absolute -bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-lg hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        {tryLabel} <ArrowRight size={15} />
      </button>
    </div>
  );
}

function MockDeckBtn({ icon, accentColor, title, subtitle, count, active, disabled }: {
  icon: React.ReactNode; accentColor: string; title: string; subtitle: string;
  count: number; active?: boolean; disabled?: boolean;
}) {
  return (
    <div className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border shrink-0
      ${active ? "border-border bg-card shadow-sm" : disabled ? "border-border bg-card opacity-40" : "border-border bg-card"}`}
    >
      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
        style={{ background: accentColor + "22", borderColor: accentColor + "55" }}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[11px] text-foreground" style={{ letterSpacing: "-0.01em" }}>{title}</p>
        <p className="text-[9px] text-muted-foreground mt-0.5 truncate">{subtitle}</p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {count > 0 && (
          <span className="text-[11px] font-bold min-w-[20px] h-5 flex items-center justify-center rounded-full px-1"
            style={{ background: accentColor + "22", color: accentColor }}>
            {count}
          </span>
        )}
        <ChevronRight size={13} className="text-muted-foreground" />
      </div>
    </div>
  );
}

function TextSection({ id, title, children, muted }: {
  id: string; title: string; children: React.ReactNode; muted?: boolean;
}) {
  return (
    <section id={id} className={"py-20 px-6 border-t border-border" + (muted ? " bg-muted/30" : "")}>
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-10" style={{ letterSpacing: "-0.03em" }}>
          {title}
        </h2>
        <div className="space-y-5 text-base text-muted-foreground leading-relaxed text-left">
          {children}
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const { enterDemo } = useDemoMode();
  const { lang } = useT();
  const L = useL();

  const handleDemo = () => {
    enterDemo();
    setLocation("/");
  };

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col">
      <NavBar />

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="pt-10 pb-24 px-6 flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-foreground leading-[1.15] mb-6 max-w-3xl mx-auto" style={{ letterSpacing: "-0.04em" }}>
          {L("hero.title")}
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto mb-10">
          {L("hero.lead")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 mb-16">
          <button
            onClick={() => setLocation("/sign-up")}
            className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity text-base"
          >
            {L("hero.signup")}
            <ArrowRight size={17} />
          </button>
          <button
            onClick={handleDemo}
            className="px-7 py-3.5 rounded-xl border border-border text-foreground font-semibold hover:bg-muted/50 transition-colors text-base"
          >
            {L("hero.demo")}
          </button>
          <a
            href={APP_APK_URL}
            className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-border text-foreground font-semibold hover:bg-muted/50 transition-colors text-base"
          >
            <Download size={17} />
            {APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}
          </a>
        </div>
        <AppPreview tryLabel={L("preview.try")} onDemo={handleDemo} />
      </section>

      {/* ── СЕКЦИЯ 1: ЧТО ЗНАЧИТ ВЫУЧИТЬ ЯЗЫК ───────────────────── */}
      <TextSection id="goals" title={L("s1.title")}>
        <p><Rich text={L("s1.intro")} /></p>
        <p><Rich text={L("s1.i1")} /></p>
        <p><Rich text={L("s1.i2")} /></p>
        <p><Rich text={L("s1.i3")} /></p>
        <p><Rich text={L("s1.outro")} /></p>
      </TextSection>

      {/* ── СЕКЦИЯ 2: ПЕРВАЯ КАРТОЧКА ────────────────────────────── */}
      <TextSection id="create" title={L("s2.title")} muted>
        <p><Rich text={L("s2.p1")} /></p>
        <p><Rich text={L("s2.p2")} /></p>
      </TextSection>

      {/* ── СЕКЦИЯ 3: УМНОЕ ПОВТОРЕНИЕ ────────────────────────────── */}
      <TextSection id="srs" title={L("s3.title")}>
        <p><Rich text={L("s3.p1")} /></p>
        <p><Rich text={L("s3.p2")} /></p>
        <ul className="space-y-3 pl-1">
          <li><Rich text={L("s3.remember")} /></li>
          <li><Rich text={L("s3.forgot")} /></li>
        </ul>
        <p><Rich text={L("s3.decks")} /></p>
        <ul className="space-y-3 pl-1">
          <li><Rich text={L("s3.d1")} /></li>
          <li><Rich text={L("s3.d2")} /></li>
          <li><Rich text={L("s3.d3")} /></li>
        </ul>
      </TextSection>

      {/* ── СЕКЦИЯ 4: КАНАЛЫ ВОСПРИЯТИЯ ──────────────────────────── */}
      <TextSection id="channels" title={L("s4.title")} muted>
        <p><Rich text={L("s4.p1")} /></p>
        <p><Rich text={L("s4.audio")} /></p>
        <p><Rich text={L("s4.paper")} /></p>
        <p><Rich text={L("s4.mirror")} /></p>
      </TextSection>

      {/* ── СЕКЦИЯ 5: ПОЛЬЗОВАТЕЛЬСКАЯ КОЛОДА ─────────────────────── */}
      <TextSection id="deck" title={L("s5.title")}>
        <p><Rich text={L("s5.p1")} /></p>
        <p><Rich text={L("s5.p2")} /></p>
        <p><Rich text={L("s5.p3")} /></p>
      </TextSection>

      {/* ── СЕКЦИЯ 6: СЦЕНАРИИ ────────────────────────────────────── */}
      <TextSection id="scenarios" title={L("s6.title")} muted>
        <p><Rich text={L("s6.p1")} /></p>
        <p><Rich text={L("s6.p2")} /></p>
        <p><Rich text={L("s6.p3")} /></p>
        <p><Rich text={L("s6.p4")} /></p>
        <p><Rich text={L("s6.p5")} /></p>
      </TextSection>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section className="py-24 px-6 border-t border-border">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-5" style={{ letterSpacing: "-0.03em" }}>
            {L("cta.title")}
          </h2>
          <p className="text-muted-foreground mb-10 leading-relaxed">
            {L("cta.text")}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => setLocation("/sign-up")}
              className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity text-base"
            >
              {L("cta.signup")}
              <ArrowRight size={17} />
            </button>
            <button
              onClick={handleDemo}
              className="px-7 py-3.5 rounded-xl border border-border text-foreground font-semibold hover:bg-muted/50 transition-colors text-base"
            >
              {L("cta.demo")}
            </button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer className="border-t border-border px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <img src={`${basePath}/logo.svg`} alt="logo" className="w-6 h-6 opacity-60" />
          <span>{L("brand")}</span>
        </div>
        <div className="flex max-w-full flex-wrap justify-center gap-x-6 gap-y-3 [overflow-wrap:anywhere]">
          <a href="#goals" className="hover:text-foreground transition-colors">{L("nav.link1")}</a>
          <a href="#srs" className="hover:text-foreground transition-colors">{L("nav.link2")}</a>
          <a href="#scenarios" className="hover:text-foreground transition-colors">{L("nav.link3")}</a>
          <Link href="/blog" className="hover:text-foreground transition-colors">{L("nav.blog")}</Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors">{lang === "ru" ? "Конфиденциальность" : "Privacy"}</Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">{lang === "ru" ? "Правила" : "Terms"}</Link>
        </div>
        <span>© 2025 {L("brand")}</span>
      </footer>
    </div>
  );
}
