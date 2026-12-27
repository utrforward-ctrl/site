import { Link, useLocation, useSearch } from "wouter";
import { useT, formatCount } from "@/lib/i18n";
import { useCards } from "@/contexts/CardsContext";
import { useTheme } from "@/contexts/ThemeContext";
import { startOfDay, startOfTomorrow } from "@/lib/srs";
import { useAuth } from "@clerk/react";
import { Sun, AlertCircle, Search, Layers, Settings, Plus, X, Download, Home, Volume2, Printer, Smartphone, CreditCard, RefreshCw } from "lucide-react";
import { ReactNode, useMemo, useState, useCallback, useEffect } from "react";
import { exportCardsToCsv } from "@/lib/exportCsv";
import { matchesCardSearch } from "@/lib/cardSearch";
import { isMirror } from "@/lib/mirror";
import { extractAudioUrls } from "@/components/LinkifiedText";
import { applyFilters, loadFilters } from "@/lib/customDeckFilters";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import { PrintDeckDialog } from "@/components/PrintDeckDialog";
import { APP_APK_URL, APP_DOWNLOAD_LABEL } from "@/lib/downloadApp";

// Блок подписки на экране истечения пробного периода.
// Показывается только когда продажа включена на сервере (app_config billing_enabled).
function ExpiredSubscribe({ t }: { t: (key: string) => string }) {
  const { getToken } = useAuth();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<"" | "monthly" | "yearly">("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/billing/status")
      .then((r) => r.json())
      .then((d) => { if (alive) setEnabled(!!d.enabled); })
      .catch(() => { if (alive) setEnabled(false); });
    return () => { alive = false; };
  }, []);

  const startCheckout = async (tier: "monthly" | "yearly") => {
    setBusy(tier);
    setError(false);
    try {
      const token = await getToken();
      const res = await fetch(`/api/billing/checkout?tier=${tier}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.url === "string" && data.url) {
          window.location.href = data.url;
          return;
        }
      }
      setError(true);
    } catch {
      setError(true);
    }
    setBusy("");
  };

  if (enabled !== true) return null;

  return (
    <div className="w-full flex flex-col gap-2 mt-2">
      <p className="text-sm font-medium text-foreground">{t("plan.sub_heading")}</p>
      <button
        type="button"
        disabled={busy !== ""}
        onClick={() => startCheckout("monthly")}
        className="h-10 rounded-2xl bg-primary text-primary-foreground text-sm font-medium transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        {busy === "monthly" ? "…" : t("plan.sub_month")}
      </button>
      <button
        type="button"
        disabled={busy !== ""}
        onClick={() => startCheckout("yearly")}
        className="h-10 rounded-2xl border border-border bg-card text-foreground text-sm font-medium transition-colors hover:bg-sidebar-accent disabled:opacity-60"
      >
        {busy === "yearly" ? "…" : t("plan.sub_year")}
      </button>
      {error && <p className="text-xs text-destructive">{t("plan.sub_err")}</p>}
    </div>
  );
}

export function Layout({ children, onSearch, searchQuery }: {
  children: ReactNode;
  onSearch?: (q: string) => void;
  searchQuery?: string;
}) {
  const { t, lang } = useT();
  const { theme } = useTheme();
  const { cards, addBlankCard, plan, trialExpired, cardLimitBlocked, lastSyncAt, syncFailed, syncNow } = useCards();
  const [location, navigate] = useLocation();
  const searchStr = useSearch();
  const urlQ = useMemo(() => new URLSearchParams(searchStr).get("q") ?? "", [searchStr]);

  const [query, setQuery] = useState(() => urlQ || (searchQuery ?? ""));

  useEffect(() => {
    if (urlQ) setQuery(urlQ);
  }, [urlQ]);

  const now = Date.now();
  const sToday = startOfDay(now);
  const sTomorrow = startOfTomorrow(now);

  const todayCount = useMemo(
    () => cards.filter(c => c.reviewAt >= sToday && c.reviewAt < sTomorrow).length,
    [cards, sToday, sTomorrow],
  );
  const overdueCount = useMemo(
    () => cards.filter(c => c.reviewAt < sToday).length,
    [cards, sToday],
  );
  const searchCount = useMemo(() => {
    return cards.filter(c => matchesCardSearch(c, query)).length;
  }, [cards, query]);

  const { start: startAudioSession } = useAudioPlayer();
  const hasAudioBoth = (c: (typeof cards)[number]) =>
    extractAudioUrls(c.front).length > 0 && extractAudioUrls(c.back).length > 0;
  const todayAudioCards = useMemo(
    () => cards.filter(c => c.reviewAt >= sToday && c.reviewAt < sTomorrow && hasAudioBoth(c)),
    [cards, sToday, sTomorrow],
  );
  // Точная копия кнопки «Слушать» пользовательской колоды: те же сохранённые
  // фильтры колоды (тег, сценарий, слово, даты, аудио). Пересчитывается на
  // каждом рендере, чтобы счётчик не отставал от смены фильтров, и ещё раз
  // в момент клика (см. onClick ниже).
  const allAudioCards = applyFilters(cards, loadFilters()).filter(hasAudioBoth);

  const openDeck = (deck: string) => {
    // Reopening the active deck must start a fresh queue, even when its path
    // hasn't changed. Keep ordinary card edits from rebuilding an active queue.
    const run = crypto.randomUUID();
    if (deck === "search") {
      navigate(`/session?deck=search&q=${encodeURIComponent(query.trim())}&run=${run}`);
    } else {
      navigate(`/session?deck=${deck}&run=${run}`);
    }
  };

  const [limitNotice, setLimitNotice] = useState(false);
  const [mirrorNotice, setMirrorNotice] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  const handleAdd = () => {
    if (isMirror()) {
      setMirrorNotice(true);
      window.setTimeout(() => setMirrorNotice(false), 4000);
      return;
    }
    if (plan?.cardLimit != null && cards.length >= plan.cardLimit) {
      setLimitNotice(true);
      window.setTimeout(() => setLimitNotice(false), 4000);
      return;
    }
    const card = addBlankCard();
    navigate(`/session?deck=new&id=${card.id}`);
  };

  const isSession = location === "/session";
  const currentSearch = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("deck");

  const handleSearch = useCallback((v: string) => {
    setQuery(v);
    onSearch?.(v);
    // While in a search session, update URL so results refresh live
    if (v.trim() && isSession && currentSearch === "search") {
      navigate(`/session?deck=search&q=${encodeURIComponent(v.trim())}`);
    }
  }, [onSearch, isSession, currentSearch, navigate]);

  const deckActive = (deck: string) => isSession && currentSearch === deck;

  if (trialExpired) {
    return (
      <div className={`h-full flex items-center justify-center bg-background ${theme} p-6`}>
        <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center flex flex-col items-center gap-3">
          <AlertCircle size={40} className="text-destructive" />
          <h1 className="text-xl font-bold text-foreground">{t("plan.expired_title")}</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">{t("plan.expired_text")}</p>
          <ExpiredSubscribe t={t} />
          <Link
            href="/landing"
            className="mt-2 inline-flex items-center gap-1.5 h-10 px-4 rounded-2xl border border-border bg-card text-foreground text-sm font-medium transition-colors hover:bg-sidebar-accent"
          >
            <Home size={16} />
            {t("nav.home")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-full flex flex-col md:flex-row bg-background ${theme}`}>
      {/* SIDEBAR */}
      <nav className={`${location === "/" ? "flex" : "hidden"} md:flex md:w-80 shrink-0 max-h-full overflow-y-auto flex-col border-b md:border-b-0 md:border-r border-sidebar-border bg-sidebar`}>

        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-sidebar-border">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground" style={{ letterSpacing: "-0.04em" }}>{t("app.title")}</h1>
              <p className="text-xs text-muted-foreground mt-0.5 tracking-wide">{t("app.subtitle")}</p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/landing"
                className="flex items-center gap-1.5 h-10 px-3 rounded-2xl border border-border bg-card text-foreground text-sm font-medium transition-colors hover:bg-sidebar-accent active:scale-95"
                data-testid="nav-home"
                title={t("nav.home")}
                aria-label={t("nav.home")}
              >
                <Home size={16} />
                <span className="hidden md:inline">{t("nav.home")}</span>
              </Link>
              <button
                onClick={handleAdd}
                className="w-10 h-10 rounded-2xl flex items-center justify-center transition-opacity hover:opacity-80 active:scale-95"
                style={{ background: "var(--today)" }}
                data-testid="fab-add"
                title={t("btn.add")}
              >
                <Plus size={20} color="#fff" />
              </button>
            </div>
          </div>

          {/* Stats bar */}
          <div className="mt-4 flex items-stretch bg-card border border-border rounded-2xl overflow-hidden">
            <StatCell icon={<Layers size={13} />} label={t("stats.total")} value={cards.length} color="text-foreground" />
            <div className="w-px bg-border" />
            <StatCell icon={<Sun size={13} />} label={t("stats.today")} value={todayCount} color="text-foreground" accent={todayCount > 0 ? "var(--today)" : undefined} />
            <div className="w-px bg-border" />
            <StatCell icon={<AlertCircle size={13} />} label={t("stats.overdue")} value={overdueCount} color="text-foreground" accent={overdueCount > 0 ? "var(--overdue)" : undefined} />
          </div>

          {/* Индикатор синхронизации: время последнего успешного обмена с сервером */}
          {(lastSyncAt != null || syncFailed) && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground" data-testid="sync-status">
              <span className="inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ background: syncFailed ? "hsl(var(--destructive))" : "var(--today)" }} />
              <span className="truncate">
                {syncFailed
                  ? t("sync.waiting")
                  : t("sync.updated").replace("{time}", new Date(lastSyncAt as number).toLocaleTimeString())}
              </span>
              <button
                onClick={() => syncNow()}
                className="ml-auto shrink-0 p-1 rounded-md transition-opacity hover:opacity-70 active:scale-95"
                title={t("sync.syncNow")}
                aria-label={t("sync.syncNow")}
                data-testid="sync-now"
              >
                <RefreshCw size={12} />
              </button>
            </div>
          )}

          {plan?.plan === "free" && plan.cardLimit != null && (
            <div className="mt-2 text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {plan.trialDaysLeft != null && (
                <span>{t("plan.trial_left").replace("{days}", formatCount(lang, "day", plan.trialDaysLeft))}</span>
              )}
              <span className={cards.length >= plan.cardLimit ? "text-destructive font-medium" : ""}>
                · {t("plan.cards_count").replace("{n}", String(cards.length)).replace("{m}", String(plan.cardLimit))}
              </span>
            </div>
          )}
          {(cardLimitBlocked || limitNotice) && plan?.cardLimit != null && (
            <div className="mt-2 text-[11px] text-destructive bg-destructive/10 border border-destructive/30 rounded-xl px-3 py-2 leading-relaxed">
              {t("plan.card_limit").replace("{n}", String(plan.cardLimit))}
            </div>
          )}
          {mirrorNotice && (
            <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2 leading-relaxed">
              {t("mirror.readonly_hint")}
            </div>
          )}
        </div>

        {/* Nav body — no scroll, fills remaining height */}
        <div className="flex-1 overflow-y-auto flex flex-col px-4 py-3 gap-3 min-h-0">

          {/* Search */}
          <div className="relative shrink-0">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              value={query}
              onChange={e => handleSearch(e.target.value)}
              placeholder={t("search.placeholder")}
              className="w-full bg-card border border-border rounded-xl pl-9 pr-8 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 transition-colors"
              data-testid="sidebar-search"
            />
            {query && (
              <button onClick={() => handleSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Сегодняшняя сессия */}
          <section className="flex flex-col flex-1 gap-2 min-h-0">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-1 shrink-0">{t("section.today")}</p>

            <DeckBtn
              icon={<Sun size={20} style={{ color: "var(--today)" }} />}
              accentColor="var(--today)"
              title={t("deck.today")}
              subtitle={todayCount ? t("deck.today.sub.has") : t("deck.today.sub.empty")}
              count={todayCount}
              active={deckActive("today")}
              disabled={todayCount === 0}
              onClick={() => openDeck("today")}
              testId="deck-today"
            />
            <DeckBtn
              icon={<AlertCircle size={20} style={{ color: "var(--overdue)" }} />}
              accentColor="var(--overdue)"
              title={t("deck.overdue")}
              subtitle={overdueCount ? t("deck.overdue.sub.has") : t("deck.overdue.sub.empty")}
              count={overdueCount}
              active={deckActive("overdue")}
              disabled={overdueCount === 0}
              onClick={() => openDeck("overdue")}
              testId="deck-overdue"
            />
            <DeckBtn
              icon={<Search size={20} style={{ color: "var(--search)" }} />}
              accentColor="var(--search)"
              title={t("deck.search")}
              subtitle={query.trim() === "" ? t("deck.search.sub.hint") : searchCount ? `«${query.trim()}»` : t("deck.search.sub.empty")}
              count={searchCount}
              active={deckActive("search")}
              disabled={searchCount === 0}
              onClick={() => openDeck("search")}
              testId="deck-search"
            />
          </section>

          {/* Фоновое прослушивание */}
          <section className="shrink-0 mt-5 space-y-2">
            <ListenBtn
              icon={<Volume2 size={16} />}
              label={t("home.listen_today")}
              count={todayAudioCards.length}
              disabled={todayAudioCards.length === 0}
              onClick={() => startAudioSession(todayAudioCards, t("deck.today"))}
              testId="listen-today"
            />
            <ListenBtn
              icon={<Volume2 size={16} />}
              label={t("home.listen_custom")}
              count={allAudioCards.length}
              disabled={allAudioCards.length === 0}
              onClick={() => startAudioSession(applyFilters(cards, loadFilters()).filter(hasAudioBoth), t("cdeck.title"))}
              testId="listen-custom"
            />
          </section>

        </div>

        {/* Bottom nav */}
        <div className="px-4 pb-4 pt-2 border-t border-sidebar-border flex gap-2">
          <Link
            href="/settings"
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors ${location === "/settings" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"}`}
            data-testid="nav-settings"
          >
            <Settings size={16} />
            <span>{t("nav.settings")}</span>
          </Link>
          <Link
            href="/pricing"
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-colors text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            data-testid="nav-pricing"
            title={t("nav.pricing")}
            aria-label={t("nav.pricing")}
          >
            <CreditCard size={16} />
          </Link>
          <button
            onClick={() => exportCardsToCsv(cards, t, lang)}
            disabled={cards.length === 0}
            title={t("btn.export_excel")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-colors text-muted-foreground hover:bg-sidebar-accent hover:text-foreground disabled:opacity-30 disabled:cursor-default"
            data-testid="nav-export"
          >
            <Download size={16} />
          </button>
          <button
            onClick={() => setPrintOpen(true)}
            disabled={cards.length === 0}
            title={t("print.title")}
            aria-label={t("print.title")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-colors text-muted-foreground hover:bg-sidebar-accent hover:text-foreground disabled:opacity-30 disabled:cursor-default"
            data-testid="nav-print"
          >
            <Printer size={16} />
          </button>
          <a
            href={APP_APK_URL}
            title={APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}
            aria-label={APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-colors text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            data-testid="nav-download-app"
          >
            <Smartphone size={16} />
          </a>
        </div>
      </nav>

      {/* MAIN */}
      {location !== "/" && !isSession && (
        <Link href="/" className="md:hidden shrink-0 px-4 py-3 font-semibold text-primary">
          ‹ {t("review.back_home")}
        </Link>
      )}
      <main className={`${location === "/" ? "hidden md:block" : "block"} flex-1 min-w-0 min-h-0 overflow-y-auto`}>
        {children}
      </main>

      {printOpen && <PrintDeckDialog onClose={() => setPrintOpen(false)} />}
    </div>
  );
}

function StatCell({ icon, label, value, color, accent }: {
  icon: ReactNode; label: string; value: number; color: string; accent?: string;
}) {
  return (
    <div className="flex-1 flex flex-col items-center py-3 gap-1">
      <div className="flex items-center gap-1.5" style={accent ? { color: accent } : {}}>
        <span className={accent ? "" : "text-muted-foreground"}>{icon}</span>
        <span className={`text-xl font-bold tracking-tight ${accent ? "" : color}`} style={{ letterSpacing: "-0.04em" }}>{value}</span>
      </div>
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">{label}</span>
    </div>
  );
}

function DeckBtn({ icon, accentColor, title, subtitle, count, active, disabled, onClick, testId }: {
  icon: ReactNode; accentColor: string; title: string; subtitle: string;
  count: number; active?: boolean; disabled?: boolean; onClick: () => void; testId?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl border transition-all text-left relative overflow-hidden shrink-0
        ${active
          ? "border-border bg-card shadow-sm"
          : disabled
            ? "border-border bg-card opacity-45 cursor-default"
            : "border-border bg-card hover:opacity-90 active:scale-[0.99] cursor-pointer"
        }`}
    >
      {/* icon */}
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
        style={{ background: accentColor + "22", borderColor: accentColor + "55" }}
      >
        {icon}
      </div>
      {/* text */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-foreground" style={{ letterSpacing: "-0.01em" }}>{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</p>
      </div>
      {/* count badge */}
      <div className="flex items-center gap-1 shrink-0">
        {count > 0 && (
          <span
            className="text-sm font-bold min-w-[24px] h-6 flex items-center justify-center rounded-full px-1.5"
            style={{ background: accentColor + "22", color: accentColor }}
          >
            {count}
          </span>
        )}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-muted-foreground">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </div>
    </button>
  );
}

function ListenBtn({ icon, label, count, disabled, onClick, testId }: {
  icon: ReactNode; label: string; count: number; disabled?: boolean; onClick: () => void; testId?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl border border-border bg-card transition-all text-left
        ${disabled ? "opacity-45 cursor-default" : "hover:opacity-90 active:scale-[0.99] cursor-pointer"}`}
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-border bg-muted/30 text-foreground">
        {icon}
      </div>
      <span className="flex-1 min-w-0 text-sm font-medium text-foreground">{label}</span>
      {count > 0 && (
        <span className="text-xs font-bold min-w-[24px] h-6 flex items-center justify-center rounded-full px-1.5 bg-muted text-foreground shrink-0">
          {count}
        </span>
      )}
    </button>
  );
}
