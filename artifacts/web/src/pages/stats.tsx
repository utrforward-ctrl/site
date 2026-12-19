import { useMemo } from "react";
import { useCards } from "@/contexts/CardsContext";
import { useT } from "@/lib/i18n";
import { Layout } from "@/components/layout";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";

const LEVEL_COLORS = ["hsl(var(--muted-foreground))", "#60a5fa", "#a78bfa", "#34d399", "#f59e0b"];

// Пояснение к уровню: через сколько дней следующий показ (лестница SRS 1/4/25/120/365).
const LEVEL_REPEAT_KEYS = ["stats.repeat_1", "stats.repeat_4", "stats.repeat_25", "stats.repeat_120", "stats.repeat_365"];

export default function Stats() {
  const { t } = useT();
  const { cards, reviewedDays } = useCards();

  const dailyData = useMemo(() => {
    const counts: Record<string, number> = {};
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      counts[d.toISOString().split("T")[0]] = 0;
    }
    cards.forEach(c => {
      if (c.lastReviewAt) {
        const key = new Date(c.lastReviewAt).toISOString().split("T")[0];
        if (key in counts) counts[key]++;
      }
    });
    return Object.entries(counts).map(([date, count]) => ({ date: date.slice(5), count }));
  }, [cards]);

  const levelDist = useMemo(() => {
    const dist = [0, 0, 0, 0, 0];
    cards.forEach(c => { dist[Math.min(4, Math.max(0, c.rememberCount ?? 0))]++; });
    return dist.map((value, i) => ({ name: `${t("stats.level_short")} ${i}`, value }));
  }, [cards, t]);

  const mastered = cards.filter(c => (c.rememberCount ?? 0) >= 4).length;

  const streak = useMemo(() => {
    if (!reviewedDays.length) return 0;
    const sorted = [...reviewedDays].sort().reverse();
    let s = 0;
    let cur = new Date().toISOString().split("T")[0];
    for (const day of sorted) {
      if (day === cur) {
        s++;
        const d = new Date(cur);
        d.setDate(d.getDate() - 1);
        cur = d.toISOString().split("T")[0];
      } else break;
    }
    return s;
  }, [reviewedDays]);

  const totalReviewed = cards.filter(c => c.lastReviewAt).length;
  const totalSolutions = cards.reduce((s, c) => s + (c.totalReviews ?? 0), 0);
  const activeDays = reviewedDays.length;
  // «Решено карточек в день»: карточки, хоть раз повторённые, / дни занятий.
  const avgCardsPerDay = activeDays > 0 ? (totalReviewed / activeDays).toFixed(1) : "0";
  // «Всего решений в день»: каждое нажатие «Помню/Не помню» / дни занятий.
  const avgSolutionsPerDay = activeDays > 0 ? (totalSolutions / activeDays).toFixed(1) : "0";
  const totalForgets = cards.reduce((s, c) => s + (c.forgetCount ?? 0), 0);

  const uniqueWords = useMemo(() => {
    // Слова собираем по Unicode-свойствам: \p{L} — любая буква любого языка
    // (покрывает все 21 язык, включая укр. і/ї/є/ґ, корейский, хинди, арабский,
    // греческий), \p{M} — комбинируемые знаки внутри слова. Апостроф склеивает
    // части слова («ім'я», «l'école»). Японский/китайский пишутся без пробелов —
    // их режет Intl.Segmenter (откат на общий токенайзер в старых браузерах).
    const WORD_RE = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
    const JA_RE = /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
    const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl
      ? new Intl.Segmenter(undefined, { granularity: "word" })
      : null;
    const tokenize = (text: string): string[] => {
      // NFC чинит тексты с раздельными диакритиками; ς→σ не даёт греческому
      // конечному сигме удваивать счёт.
      const norm = text.normalize("NFC").toLowerCase().replace(/ς/g, "σ");
      if (segmenter && JA_RE.test(norm)) {
        const out: string[] = [];
        for (const seg of segmenter.segment(norm)) {
          if (/[\p{L}\p{M}]/u.test(seg.segment)) out.push(seg.segment);
        }
        return out;
      }
      return norm.match(WORD_RE) ?? [];
    };
    // Однобуквенные выбрасываем только для алфавитов с пробелами: корейский
    // слоговой блок и канси/кана-иероглиф — полноценное слово в один символ.
    // Однобуквенные частицы японского (は, を) иероглифами не являются и не считаются.
    const SINGLE_CHAR_WORD_RE = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
    const isWord = (w: string): boolean => w.length > 1 || SINGLE_CHAR_WORD_RE.test(w);
    const wordSet = new Set<string>();
    for (const card of cards) {
      const text = card.back.replace(/(?:https?:\/\/|www\.)\S+/g, " ");
      for (const w of tokenize(text)) {
        if (isWord(w)) wordSet.add(w);
      }
    }
    return wordSet.size;
  }, [cards]);

  return (
    <Layout>
      <div className="p-5 space-y-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">{t("stats.title")}</h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MiniStat label={t("stats.total")} value={cards.length} />
          <MiniStat label={t("stats.mastered")} value={mastered} />
          <MiniStat label={t("stats.streak")} value={streak} />
          <MiniStat label={t("stats.avg_cards")} value={avgCardsPerDay} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <MiniStat label={t("stats.total_solutions")} value={totalSolutions} />
          <MiniStat label={t("stats.avg_solutions")} value={avgSolutionsPerDay} />
          <MiniStat label={t("stats.total_forgets")} value={totalForgets} />
          <MiniStat
            label={t("stats.unique_words")}
            value={uniqueWords}
            tooltip={t("stats.unique_words_tooltip")}
          />
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">{t("stats.14days")}</h2>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={dailyData} barSize={14}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={22} />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: 12, color: "hsl(var(--foreground))" }}
                cursor={{ fill: "hsl(var(--muted))" }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} fill="hsl(var(--primary))" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">{t("stats.levels")}</h2>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={levelDist} dataKey="value" cx="50%" cy="50%" outerRadius={68} innerRadius={36} paddingAngle={2}>
                  {levelDist.map((_, i) => <Cell key={i} fill={LEVEL_COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "10px", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2 w-full">
              {levelDist.map((entry, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: LEVEL_COLORS[i] }} />
                  <span className="text-sm text-muted-foreground">{t("stats.level")} {i} <span className="text-muted-foreground/70">({t(LEVEL_REPEAT_KEYS[i])})</span></span>
                  <div className="flex-1 min-w-[24px] bg-muted rounded-full h-1.5">
                    <div className="h-1.5 rounded-full" style={{ width: `${cards.length > 0 ? (entry.value / cards.length) * 100 : 0}%`, background: LEVEL_COLORS[i] }} />
                  </div>
                  <span className="text-sm font-semibold text-foreground w-6 text-right">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function MiniStat({ label, value, tooltip }: { label: string; value: number | string; tooltip?: string }) {
  return (
    <div
      className="rounded-2xl border border-border bg-card p-4 shadow-sm"
      title={tooltip}
      style={tooltip ? { cursor: "help" } : undefined}
    >
      <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-1 font-medium">{label}</p>
      <p className="text-2xl font-bold text-foreground" style={{ letterSpacing: "-0.04em" }}>{value}</p>
    </div>
  );
}
