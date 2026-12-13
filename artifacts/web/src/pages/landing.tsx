import { useLocation } from "wouter";
import { Show } from "@clerk/react";
import { useDemoMode } from "@/App";
import { useT } from "@/lib/i18n";
import {
  BookOpen, Repeat, Brain, ArrowRight, Smartphone, Monitor,
  CheckCircle2, Zap, BarChart2, Tag, Upload, Moon,
  Layers, Sun, AlertCircle, Search, Settings, Plus, Download, ChevronRight, Store,
} from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function NavBar() {
  const [, setLocation] = useLocation();
  const { t } = useT();
  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b border-white/10 bg-background/80 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <img src={`${basePath}/logo.svg`} alt="logo" className="w-8 h-8" />
        <span className="font-bold text-foreground tracking-tight">Учебное пространство</span>
      </div>
      <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
        <a href="#how" className="hover:text-foreground transition-colors">Как работает</a>
        <a href="#features" className="hover:text-foreground transition-colors">Возможности</a>
        <a href="#mobile" className="hover:text-foreground transition-colors">Мобильное</a>
      </nav>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setLocation("/marketplace")}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted/50 transition-colors"
        >
          <Store size={15} />
          {t("marketplace.button")}
        </button>
        <Show when="signed-in">
          <button
            onClick={() => setLocation("/")}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Открыть приложение
          </button>
        </Show>
        <Show when="signed-out">
          <button
            onClick={() => setLocation("/sign-in")}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Войти
          </button>
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Начать бесплатно
          </button>
        </Show>
      </div>
    </header>
  );
}

function AppPreview() {
  const { enterDemo } = useDemoMode();
  const [, setLocation] = useLocation();

  const handleDemo = () => {
    enterDemo();
    setLocation("/");
  };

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
          <span className="ml-3 text-xs text-muted-foreground font-mono">учебное-пространство.app</span>
        </div>

        <div className="flex" style={{ height: 400 }}>
          {/* ── SIDEBAR ── */}
          <div className="w-64 shrink-0 border-r border-border bg-sidebar flex flex-col">

            {/* Header */}
            <div className="px-4 pt-4 pb-3 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-bold text-sm text-foreground" style={{ letterSpacing: "-0.04em" }}>Карточки</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 tracking-wide">Интервальное повторение</p>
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
                  <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">Всего</span>
                </div>
                <div className="w-px bg-border" />
                {/* Today */}
                <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
                  <div className="flex items-center gap-1" style={{ color: todayColor }}>
                    <Sun size={11} />
                    <span className="text-base font-bold" style={{ letterSpacing: "-0.04em" }}>5</span>
                  </div>
                  <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">На сегодня</span>
                </div>
                <div className="w-px bg-border" />
                {/* Overdue */}
                <div className="flex-1 flex flex-col items-center py-2.5 gap-0.5">
                  <div className="flex items-center gap-1" style={{ color: overdueColor }}>
                    <AlertCircle size={11} />
                    <span className="text-base font-bold" style={{ letterSpacing: "-0.04em" }}>3</span>
                  </div>
                  <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">Просрочено</span>
                </div>
              </div>
            </div>

            {/* Nav body */}
            <div className="flex-1 px-3 py-3 flex flex-col gap-2.5 overflow-hidden">

              {/* Search bar */}
              <div className="relative shrink-0">
                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <div className="w-full bg-card border border-border rounded-xl pl-8 pr-3 py-2 text-[11px] text-muted-foreground">
                  Поиск по карточкам…
                </div>
              </div>

              {/* Section label */}
              <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest px-1 shrink-0">Сегодняшняя сессия</p>

              {/* Deck: Today */}
              <MockDeckBtn icon={<Sun size={16} style={{ color: todayColor }} />} accentColor={todayColor} title="На сегодня" subtitle="К повторению сейчас" count={5} active />
              {/* Deck: Overdue */}
              <MockDeckBtn icon={<AlertCircle size={16} style={{ color: overdueColor }} />} accentColor={overdueColor} title="Просроченные" subtitle="Пропущенные за прошлые дни" count={3} />
              {/* Deck: Search */}
              <MockDeckBtn icon={<Search size={16} style={{ color: searchColor }} />} accentColor={searchColor} title="По поиску" subtitle="Введите запрос в строку поиска" count={0} disabled />
            </div>

            {/* Bottom nav */}
            <div className="px-3 pb-3 pt-2 border-t border-border flex gap-1.5">
              <div className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary/15 text-primary text-[11px] font-medium">
                <BarChart2 size={13} /> Статистика
              </div>
              <div className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-muted-foreground text-[11px]">
                <Settings size={13} /> Настройки
              </div>
              <div className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-muted-foreground text-[11px]">
                <Download size={13} />
              </div>
            </div>
          </div>

          {/* ── MAIN: Card review ── */}
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8">
            <div className="w-full max-w-xs">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-3 text-center">Карточка</p>
              <div className="rounded-2xl border border-border bg-background p-5 text-center shadow-sm">
                <p className="text-lg font-bold text-foreground mb-1" style={{ letterSpacing: "-0.02em" }}>se souvenir de</p>
                <div className="w-8 h-px bg-border mx-auto my-3" />
                <p className="text-sm text-muted-foreground">помнить / вспоминать</p>
                <div className="flex gap-2 mt-4 justify-center">
                  <div className="flex-1 max-w-[90px] py-2 rounded-xl border border-border text-[11px] font-semibold text-muted-foreground text-center cursor-default">Не помню</div>
                  <div className="flex-1 max-w-[90px] py-2 rounded-xl text-[11px] font-semibold text-center cursor-default" style={{ background: todayColor, color: "#0f1419" }}>Помню!</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={handleDemo}
        className="absolute -bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-lg hover:opacity-90 transition-opacity whitespace-nowrap"
      >
        Попробовать без регистрации <ArrowRight size={15} />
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

function StepCard({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="flex gap-5">
      <div className="w-10 h-10 shrink-0 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-sm">{n}</div>
      <div>
        <p className="font-semibold text-foreground mb-1">{title}</p>
        <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }: { icon: React.ElementType; title: string; desc: string }) {
  return (
    <div className="p-5 rounded-2xl border border-border bg-card space-y-3">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
        <Icon size={20} className="text-primary" />
      </div>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}

function SrsVisual() {
  const days = [1, 4, 10, 25, 60, 120, 365];
  const labels = ["1д", "4д", "10д", "25д", "60д", "4м", "1г"];
  return (
    <div className="flex items-end gap-2 h-20">
      {days.map((d, i) => (
        <div key={d} className="flex flex-col items-center gap-1 flex-1">
          <div
            className="w-full rounded-t-md"
            style={{
              height: `${Math.round(20 + (i / (days.length - 1)) * 55)}px`,
              background: `hsl(174 75% ${40 + i * 4}%)`,
              opacity: 0.85,
            }}
          />
          <span className="text-[9px] text-muted-foreground">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const { enterDemo } = useDemoMode();

  const handleDemo = () => {
    enterDemo();
    setLocation("/");
  };

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col">
      <NavBar />

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="pt-28 pb-24 px-6 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
          <Repeat size={13} />
          Умное повторение · модификация SM-2
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-foreground leading-[1.1] mb-5 max-w-2xl" style={{ letterSpacing: "-0.04em" }}>
          Учите языки<br />умнее, не больше
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed max-w-xl mb-10">
          Создавайте карточки с переводом, занимайтесь по оптимальному расписанию
          и синхронизируйте прогресс между сайтом и телефоном.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 mb-16">
          <button
            onClick={() => setLocation("/sign-up")}
            className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity text-base"
          >
            Зарегистрироваться бесплатно
            <ArrowRight size={17} />
          </button>
          <button
            onClick={handleDemo}
            className="px-7 py-3.5 rounded-xl border border-border text-foreground font-semibold hover:bg-muted/50 transition-colors text-base"
          >
            Посмотреть демо
          </button>
        </div>
        <AppPreview />
      </section>

      {/* ── КАК РАБОТАЕТ ─────────────────────────────────────────── */}
      <section id="how" className="py-20 px-6 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-3 text-center">Метод</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-4" style={{ letterSpacing: "-0.03em" }}>
            Как работает интервальное повторение
          </h2>
          <p className="text-muted-foreground text-center max-w-xl mx-auto mb-14 leading-relaxed">
            Умное повторение (модификация SM-2) показывает карточку именно тогда, когда вы вот-вот забудете — в этот момент мозг запоминает лучше всего.
          </p>
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <StepCard n="1" title="Создайте карточку" desc="Напишите слово или фразу на иностранном языке и её перевод. Добавьте теги для удобной фильтрации." />
              <StepCard n="2" title="Занимайтесь ежедневно" desc="Каждый день приложение показывает только те карточки, которые нужно повторить — обычно это 5–15 минут." />
              <StepCard n="3" title="Нажимайте «Помню» или «Не помню»" desc="Если вы помните — интервал до следующего повторения увеличивается. Забыли — карточка вернётся скоро." />
              <StepCard n="4" title="Прогресс сам накапливается" desc="Слова переходят на уровни 1→5. Уровень 5 — карточка появится через год. Это и есть долгосрочная память." />
            </div>
            <div className="p-6 rounded-2xl border border-border bg-card space-y-5">
              <div className="flex items-center gap-3 mb-2">
                <Brain size={20} className="text-primary" />
                <p className="font-semibold text-foreground">Расписание повторений</p>
              </div>
              <SrsVisual />
              <p className="text-xs text-muted-foreground">Если вы помните слово — следующее повторение откладывается. 1 день → 4 дня → 25 дней → год.</p>
              <div className="space-y-2 pt-2">
                {[
                  { level: "Уровень 1", next: "завтра", color: "#5eead4" },
                  { level: "Уровень 2", next: "через 4 дня", color: "#5eead4" },
                  { level: "Уровень 3", next: "через 25 дней", color: "#5eead4" },
                  { level: "Уровень 4", next: "через 4 месяца", color: "#5eead4" },
                  { level: "Уровень 5", next: "через год", color: "#5eead4" },
                ].map(({ level, next, color }) => (
                  <div key={level} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{level}</span>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={13} style={{ color }} />
                      <span className="text-foreground font-medium">{next}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ВОЗМОЖНОСТИ ──────────────────────────────────────────── */}
      <section id="features" className="py-20 px-6 bg-muted/30 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-3 text-center">Возможности</p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-14" style={{ letterSpacing: "-0.03em" }}>
            Всё для эффективного обучения
          </h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
            <FeatureCard icon={Brain} title="Умное повторение" desc="Модификация SM-2: показывает карточку именно тогда, когда вы вот-вот забудете. Оптимальный момент для запоминания." />
            <FeatureCard icon={Repeat} title="Синхронизация" desc="Один аккаунт для сайта и мобильного приложения. Прогресс синхронизируется мгновенно." />
            <FeatureCard icon={Tag} title="Теги и фильтры" desc="Организуйте карточки по темам, уровням или языкам. Запускайте сессию только по нужным тегам." />
            <FeatureCard icon={BarChart2} title="Статистика" desc="Графики прогресса за 14 дней, серия дней подряд, распределение по уровням освоения." />
            <FeatureCard icon={Upload} title="Импорт из Excel" desc="Загружайте готовые наборы карточек из .xlsx файла по нашему шаблону. Быстрое пополнение колоды." />
            <FeatureCard icon={Moon} title="Тёмная тема" desc="Тёмный и светлый режим. Приятно заниматься и утром, и вечером." />
          </div>
        </div>
      </section>

      {/* ── МОБИЛЬНОЕ ПРИЛОЖЕНИЕ ─────────────────────────────────── */}
      <section id="mobile" className="py-20 px-6 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-3">Мобильное</p>
              <h2 className="text-3xl font-bold text-foreground mb-5" style={{ letterSpacing: "-0.03em" }}>
                Занимайтесь где угодно
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Нативное приложение для iOS и Android. Тот же аккаунт, те же карточки — занимайтесь в метро, кафе или перед сном.
              </p>
              <div className="space-y-4">
                {[
                  { icon: Smartphone, text: "iOS и Android через Expo" },
                  { icon: Repeat, text: "Автоматическая синхронизация с сайтом" },
                  { icon: Zap, text: "Быстрые сессии — 5 минут в день достаточно" },
                  { icon: Monitor, text: "Единый аккаунт для всех устройств" },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-3 text-sm text-foreground">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon size={15} className="text-primary" />
                    </div>
                    {text}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-center">
              <div className="w-56 rounded-[2.5rem] border-4 border-border bg-card shadow-2xl overflow-hidden" style={{ height: 420 }}>
                <div className="bg-muted/40 border-b border-border px-4 py-3 flex items-center justify-center">
                  <div className="w-16 h-1.5 bg-border rounded-full" />
                </div>
                <div className="p-4 space-y-3">
                  <div className="text-center mb-4">
                    <p className="font-bold text-foreground text-sm">Карточки</p>
                    <p className="text-[10px] text-muted-foreground">Интервальное повторение</p>
                  </div>
                  <div className="rounded-xl border border-border p-3 text-center bg-background">
                    <p className="text-xs font-semibold text-foreground">maîtriser</p>
                    <p className="text-[10px] text-muted-foreground mt-1">освоить в совершенстве</p>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1 py-2 rounded-xl border border-border text-center text-[10px] text-muted-foreground font-medium">Не помню</div>
                    <div className="flex-1 py-2 rounded-xl text-center text-[10px] font-semibold text-[#0f1419]" style={{ background: "#5eead4" }}>Помню!</div>
                  </div>
                  <div className="pt-2 space-y-1.5">
                    {[["☀", "5", "На сегодня"], ["⚠", "2", "Просрочено"]].map(([ic, n, l]) => (
                      <div key={l} className="flex items-center justify-between text-[10px] px-1">
                        <span className="text-muted-foreground">{l}</span>
                        <span className="font-bold text-foreground">{ic} {n}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section className="py-24 px-6 border-t border-border">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-5" style={{ letterSpacing: "-0.03em" }}>
            Начните учиться сегодня
          </h2>
          <p className="text-muted-foreground mb-10 leading-relaxed">
            Бесплатно. Без кредитной карты. Создайте аккаунт и начните добавлять карточки прямо сейчас.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => setLocation("/sign-up")}
              className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity text-base"
            >
              Создать аккаунт
              <ArrowRight size={17} />
            </button>
            <button
              onClick={handleDemo}
              className="px-7 py-3.5 rounded-xl border border-border text-foreground font-semibold hover:bg-muted/50 transition-colors text-base"
            >
              Сначала посмотреть демо
            </button>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer className="border-t border-border px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <img src={`${basePath}/logo.svg`} alt="logo" className="w-6 h-6 opacity-60" />
          <span>Учебное пространство</span>
        </div>
        <div className="flex gap-6">
          <a href="#how" className="hover:text-foreground transition-colors">Как работает</a>
          <a href="#features" className="hover:text-foreground transition-colors">Возможности</a>
          <a href="#mobile" className="hover:text-foreground transition-colors">Мобильное</a>
        </div>
        <span>© 2025 Учебное пространство</span>
      </footer>
    </div>
  );
}
