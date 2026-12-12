import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth, useClerk } from "@clerk/react";
import { useT, LANGUAGES, type Language } from "@/lib/i18n";
import { useTheme } from "@/contexts/ThemeContext";
import { clearCardsLocalCache, useCards } from "@/contexts/CardsContext";
import { Layout } from "@/components/layout";
import { Sun, Moon, Download, Globe, FileSpreadsheet, Upload, Trash2, Tag, Calendar, HelpCircle, Layers, ArrowLeftRight, SlidersHorizontal, LogOut } from "lucide-react";
import { exportCardsToExcel, downloadTemplate } from "@/lib/exportExcel";
import { importCardsFromExcel } from "@/lib/importExcel";
import { DatePicker } from "@/components/DatePicker";
import { useLocation } from "wouter";
import { useMirror, setMirror } from "@/lib/mirror";

function dayStart(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function dayEnd(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export default function Settings() {
  const { t, lang, setLang } = useT();
  const { theme, setTheme } = useTheme();
  const { cards, reviewedDays, importCards, deduplicateCards, deleteManyCards } = useCards();
  const { signOut } = useClerk();
  const { userId } = useAuth();
  const [, navigate] = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);
  const mirror = useMirror();

  const handleSignOut = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      clearCardsLocalCache(userId ?? undefined);
      await signOut();
      navigate("/");
    } finally {
      setLoggingOut(false);
    }
  }, [loggingOut, navigate, signOut, userId]);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify({ cards, reviewedDays }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "cards_export.json"; a.click();
    URL.revokeObjectURL(url);
  }, [cards, reviewedDays]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{ added: number; merged: number; skipped: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleImport = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus(null);
    setImportError(null);
    try {
      const result = await importCardsFromExcel(file);
      const { added, merged } = importCards(result.cards);
      setImportStatus({ added, merged, skipped: result.skipped });
    } catch (error) {
      setImportError(error instanceof Error ? error.message : t("settings.import_error"));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [importCards]);

  // ── Dedup ──────────────────────────────────────────────────────────────
  const [dedupResult, setDedupResult] = useState<number | null>(null);
  const [pendingDedup, setPendingDedup] = useState(false);

  const handleDedupPreview = useCallback(() => {
    setPendingDedup(true);
    setDedupResult(null);
  }, []);

  const handleDedupConfirm = useCallback(() => {
    const count = deduplicateCards();
    setDedupResult(count);
    setPendingDedup(false);
  }, [deduplicateCards]);

  // ── Delete by tag ──────────────────────────────────────────────────────
  const [tagInput, setTagInput] = useState("");
  const [pendingTag, setPendingTag] = useState(false);
  const [tagDeleteResult, setTagDeleteResult] = useState<number | null>(null);

  const allTags = useMemo(() =>
    [...new Set(cards.flatMap(c => c.tags))].sort(), [cards]);

  const tagMatchIds = useMemo(() => {
    const trimmed = tagInput.trim().toLowerCase();
    if (!trimmed) return [];
    return cards.filter(c => c.tags.some(t => t.toLowerCase() === trimmed)).map(c => c.id);
  }, [cards, tagInput]);

  const handleTagDelete = useCallback(() => {
    setPendingTag(true);
    setTagDeleteResult(null);
  }, []);

  const handleTagConfirm = useCallback(() => {
    deleteManyCards(tagMatchIds);
    setTagDeleteResult(tagMatchIds.length);
    setTagInput("");
    setPendingTag(false);
  }, [deleteManyCards, tagMatchIds]);

  // ── Delete by date ─────────────────────────────────────────────────────
  const [dateMode, setDateMode] = useState<"exact" | "range" | "before">("exact");
  const [dateExact, setDateExact] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [dateBefore, setDateBefore] = useState("");
  const [pendingDate, setPendingDate] = useState(false);
  const [dateDeleteResult, setDateDeleteResult] = useState<number | null>(null);

  const dateMatchIds = useMemo(() => {
    if (dateMode === "exact") {
      if (!dateExact) return [];
      const start = dayStart(dateExact);
      const end = dayEnd(dateExact);
      return cards.filter(c => (c.createdAt ?? 0) >= start && (c.createdAt ?? 0) <= end).map(c => c.id);
    }
    if (dateMode === "range") {
      if (!dateFrom && !dateTo) return [];
      const start = dateFrom ? dayStart(dateFrom) : 0;
      const end = dateTo ? dayEnd(dateTo) : Infinity;
      return cards.filter(c => (c.createdAt ?? 0) >= start && (c.createdAt ?? 0) <= end).map(c => c.id);
    }
    if (dateMode === "before") {
      if (!dateBefore) return [];
      const limit = dayStart(dateBefore);
      return cards.filter(c => (c.createdAt ?? 0) < limit).map(c => c.id);
    }
    return [];
  }, [cards, dateMode, dateExact, dateFrom, dateTo, dateBefore]);

  const handleDateDelete = useCallback(() => {
    setPendingDate(true);
    setDateDeleteResult(null);
  }, []);

  const handleDateConfirm = useCallback(() => {
    deleteManyCards(dateMatchIds);
    setDateDeleteResult(dateMatchIds.length);
    setDateExact(""); setDateFrom(""); setDateTo(""); setDateBefore("");
    setPendingDate(false);
  }, [deleteManyCards, dateMatchIds]);

  return (
    <Layout>
      <div className="p-5 space-y-5 max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("settings.title")}</h1>

        <SettingsBlock title={t("settings.language")}>
          <LanguageSelect lang={lang} setLang={setLang} />
        </SettingsBlock>

        <SettingsBlock title={t("settings.theme")}>
          <div className="flex gap-2">
            <ThemeBtn active={theme === "dark"} onClick={() => setTheme("dark")} data-testid="btn-theme-dark">
              <Moon size={14} /> {t("settings.dark")}
            </ThemeBtn>
            <ThemeBtn active={theme === "light"} onClick={() => setTheme("light")} data-testid="btn-theme-light">
              <Sun size={14} /> {t("settings.light")}
            </ThemeBtn>
          </div>
        </SettingsBlock>

        <SettingsBlock title={t("settings.mode")} desc={t("settings.mode_desc")}>
          <div className="flex gap-2">
            <ThemeBtn active={!mirror} onClick={() => setMirror(false)} data-testid="btn-mode-normal">
              <Layers size={14} /> {t("settings.mode_normal")}
            </ThemeBtn>
            <ThemeBtn active={mirror} onClick={() => setMirror(true)} data-testid="btn-mode-mirror">
              <ArrowLeftRight size={14} /> {t("settings.mode_mirror")}
            </ThemeBtn>
          </div>
        </SettingsBlock>

        <SettingsBlock title={t("settings.account")} desc={t("settings.account_desc")}>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={loggingOut}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-300 dark:border-red-800 bg-background text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50 disabled:cursor-wait"
            data-testid="btn-sign-out"
          >
            <LogOut size={14} />
            {loggingOut ? t("settings.logging_out") : t("settings.logout")}
          </button>
        </SettingsBlock>

        <SettingsBlock title={t("settings.export")} desc={t("settings.export_desc")}>
          <button
            onClick={exportData}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
            data-testid="btn-export"
          >
            <Download size={14} />
            {t("settings.export_btn")}
          </button>
          <p className="text-xs text-muted-foreground mt-2">{cards.length} {t("settings.cards_count")}</p>
        </SettingsBlock>

        <SettingsBlock title={t("settings.import")} desc={t("settings.import_desc")}>
          <div className="space-y-3">
            <button
              onClick={() => downloadTemplate()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
            >
              <FileSpreadsheet size={14} />
              {t("settings.import_template")}
            </button>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={handleImport}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
              >
                <Upload size={14} />
                {t("settings.import_upload")}
              </button>
            </div>

            {importStatus && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                {importStatus.added > 0 && `${t("settings.import_added")} ${importStatus.added} ${t("settings.cards_count")}`}
                {importStatus.added > 0 && importStatus.merged > 0 && ", "}
                {importStatus.merged > 0 && `${t("settings.import_merged")} ${importStatus.merged}`}
                {importStatus.added === 0 && importStatus.merged === 0 && t("settings.import_none")}
                {importStatus.skipped > 0 && `, ${t("settings.import_skipped")} ${importStatus.skipped} ${t("settings.import_skip_reason")}`}
              </p>
            )}
            {importError && (
              <p className="text-xs text-red-500">{importError}</p>
            )}
          </div>
        </SettingsBlock>

        {/* ── Все карточки ── */}
        <SettingsBlock title={t("section.all")}>
          <button
            onClick={() => navigate("/session?deck=all")}
            disabled={cards.length === 0}
            data-testid="settings-deck-all"
            className="w-full flex flex-col px-5 py-5 rounded-2xl border border-border bg-background transition-all text-left min-h-[120px] hover:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:cursor-default"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              style={{ background: "var(--all)22", borderColor: "var(--all)55" }}
            >
              <Layers size={18} style={{ color: "var(--all)" }} />
            </div>
            <div className="mt-3 flex-1">
              <p className="font-semibold text-sm text-foreground">{t("deck.all")}</p>
              <p className="text-xs text-muted-foreground mt-1">{cards.length ? t("deck.all.sub.has") : t("deck.all.sub.empty")}</p>
            </div>
            <div className="flex items-center justify-end gap-1.5 mt-auto pt-2">
              <span className="text-2xl font-bold" style={{ color: cards.length > 0 ? "var(--all)" : "var(--muted-foreground)", letterSpacing: "-0.04em" }}>{cards.length}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-muted-foreground">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </button>
        </SettingsBlock>

        {/* ── Пользовательская колода ── */}
        <SettingsBlock title={t("cdeck.settings_entry")}>
          <p className="text-sm text-muted-foreground -mt-1">{t("cdeck.settings_entry_desc")}</p>
          <button
            onClick={() => navigate("/custom-deck")}
            disabled={cards.length === 0}
            className="w-full flex items-center justify-between px-5 py-4 rounded-2xl border border-border bg-background transition-all text-left hover:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:cursor-default"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-border bg-muted/30">
                <SlidersHorizontal size={16} className="text-foreground" />
              </div>
              <div>
                <p className="font-semibold text-sm text-foreground">{t("cdeck.settings_entry")}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t("cdeck.desc")}</p>
              </div>
            </div>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-muted-foreground shrink-0">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </SettingsBlock>

        {/* ── Delete cards block ── */}
        <SettingsBlock title={t("settings.delete_section")}>
          <div className="space-y-5">

            {/* Dedup */}
            <SubSection
              icon={<Trash2 size={14} />}
              title={t("settings.dedup")}
              tooltip={t("settings.dedup_desc")}
            >
              {!pendingDedup ? (
                <button
                  onClick={handleDedupPreview}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Trash2 size={13} />
                  {t("settings.dedup_btn")}
                </button>
              ) : (
                <ConfirmRow
                  label={t("settings.dedup_btn")}
                  onConfirm={handleDedupConfirm}
                  onCancel={() => setPendingDedup(false)}
                  t={t}
                />
              )}
              {dedupResult !== null && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                  {dedupResult === 0 ? t("settings.dedup_none") : `${t("settings.dedup_removed")} ${dedupResult}`}
                </p>
              )}
            </SubSection>

            <Divider />

            {/* Delete by tag */}
            <SubSection
              icon={<Tag size={14} />}
              title={t("settings.delete_by_tag")}
              tooltip={t("settings.delete_by_tag_desc")}
            >
              <datalist id="tags-list">
                {allTags.map(tag => <option key={tag} value={tag} />)}
              </datalist>
              <input
                type="text"
                list="tags-list"
                value={tagInput}
                onChange={e => { setTagInput(e.target.value); setPendingTag(false); setTagDeleteResult(null); }}
                placeholder={t("settings.delete_by_tag_placeholder")}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
              {tagInput.trim() && (
                <p className="text-xs text-muted-foreground">
                  {tagMatchIds.length > 0
                    ? `${t("settings.delete_preview")} ${tagMatchIds.length} ${t("settings.cards_count")}`
                    : t("settings.delete_preview_none")}
                </p>
              )}
              {tagMatchIds.length > 0 && !pendingTag && (
                <button
                  onClick={handleTagDelete}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-red-300 dark:border-red-800 bg-background text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 size={13} />
                  {t("settings.delete_by_tag_btn")}
                </button>
              )}
              {pendingTag && (
                <ConfirmRow
                  label={`${tagMatchIds.length} ${t("settings.cards_count")}`}
                  onConfirm={handleTagConfirm}
                  onCancel={() => setPendingTag(false)}
                  t={t}
                  danger
                />
              )}
              {tagDeleteResult !== null && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {t("settings.delete_done")} {tagDeleteResult}
                </p>
              )}
            </SubSection>

            <Divider />

            {/* Delete by date */}
            <SubSection
              icon={<Calendar size={14} />}
              title={t("settings.delete_by_date")}
              tooltip={t("settings.delete_by_date_desc")}
            >
              <div className="flex gap-1.5 flex-wrap">
                {(["exact", "range", "before"] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => { setDateMode(mode); setPendingDate(false); setDateDeleteResult(null); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors
                      ${dateMode === mode
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border text-foreground hover:bg-muted/50"}`}
                  >
                    {t(`settings.delete_date_${mode}`)}
                  </button>
                ))}
              </div>

              {dateMode === "exact" && (
                <DatePicker
                  value={dateExact}
                  onChange={v => { setDateExact(v); setPendingDate(false); setDateDeleteResult(null); }}
                  lang={lang}
                />
              )}
              {dateMode === "range" && (
                <div className="flex flex-col gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">{t("settings.delete_date_from")}</p>
                    <DatePicker value={dateFrom} onChange={v => { setDateFrom(v); setPendingDate(false); setDateDeleteResult(null); }} lang={lang} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">{t("settings.delete_date_to")}</p>
                    <DatePicker value={dateTo} onChange={v => { setDateTo(v); setPendingDate(false); setDateDeleteResult(null); }} lang={lang} />
                  </div>
                </div>
              )}
              {dateMode === "before" && (
                <DatePicker
                  value={dateBefore}
                  onChange={v => { setDateBefore(v); setPendingDate(false); setDateDeleteResult(null); }}
                  lang={lang}
                />
              )}

              {dateMatchIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {t("settings.delete_preview")} {dateMatchIds.length} {t("settings.cards_count")}
                </p>
              )}
              {((dateMode === "exact" && dateExact) || (dateMode === "range" && (dateFrom || dateTo)) || (dateMode === "before" && dateBefore)) && dateMatchIds.length === 0 && (
                <p className="text-xs text-muted-foreground">{t("settings.delete_preview_none")}</p>
              )}

              {dateMatchIds.length > 0 && !pendingDate && (
                <button
                  onClick={handleDateDelete}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-red-300 dark:border-red-800 bg-background text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 size={13} />
                  {t("settings.delete_btn")}
                </button>
              )}
              {pendingDate && (
                <ConfirmRow
                  label={`${dateMatchIds.length} ${t("settings.cards_count")}`}
                  onConfirm={handleDateConfirm}
                  onCancel={() => setPendingDate(false)}
                  t={t}
                  danger
                />
              )}
              {dateDeleteResult !== null && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {t("settings.delete_done")} {dateDeleteResult}
                </p>
              )}
            </SubSection>

          </div>
        </SettingsBlock>
      </div>
    </Layout>
  );
}

// Выпадающий выбор языка: кнопка с текущим языком открывает список всех 21.
function LanguageSelect({ lang, setLang }: { lang: Language; setLang: (l: Language) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const current = LANGUAGES.find((l) => l.code === lang);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-muted text-foreground text-sm font-medium hover:opacity-90 transition-opacity"
      >
        <Globe size={14} />
        {current?.native ?? lang}
        <span className="text-muted-foreground text-xs">▾</span>
      </button>
      {open && (
        <div className="absolute left-0 z-50 mt-2 w-60 max-h-72 overflow-y-auto rounded-xl border border-border bg-card shadow-xl p-1.5">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => { setLang(l.code); setOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                l.code === lang ? "bg-primary text-primary-foreground font-semibold" : "text-foreground hover:bg-muted"
              }`}
            >
              {l.native}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SettingsBlock({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-3">
      <div>
        <p className="font-semibold text-foreground">{title}</p>
        {desc && <p className="text-sm text-muted-foreground mt-0.5">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function SubSection({ icon, title, tooltip, children }: { icon: React.ReactNode; title: string; tooltip: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-sm font-medium text-foreground">{title}</span>
        <span title={tooltip} className="text-muted-foreground cursor-help ml-0.5 hover:text-foreground transition-colors">
          <HelpCircle size={13} />
        </span>
      </div>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="border-t border-border" />;
}


function ConfirmRow({ label, onConfirm, onCancel, t, danger }: {
  label: string;
  onConfirm: () => void;
  onCancel: () => void;
  t: (k: string) => string;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs text-muted-foreground">{t("settings.delete_preview")} {label}</span>
      <button
        onClick={onConfirm}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
          ${danger
            ? "bg-red-600 text-white hover:bg-red-700"
            : "bg-destructive text-destructive-foreground hover:opacity-90"}`}
      >
        {t("settings.delete_confirm")}
      </button>
      <button
        onClick={onCancel}
        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-background text-foreground hover:bg-muted/50 transition-colors"
      >
        {t("settings.delete_cancel")}
      </button>
    </div>
  );
}

function ThemeBtn({ active, onClick, children, ...rest }: { active: boolean; onClick: () => void; children: React.ReactNode; [k: string]: unknown }) {
  return (
    <button
      onClick={onClick}
      {...rest}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition-colors
        ${active ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-foreground hover:bg-muted/50"}`}
    >
      {children}
    </button>
  );
}
