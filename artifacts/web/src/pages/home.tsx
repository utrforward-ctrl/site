import { useCards } from "@/contexts/CardsContext";
import { useT } from "@/lib/i18n";
import { Layout } from "@/components/layout";
import { Inbox, Store } from "lucide-react";
import { useLocation } from "wouter";

export default function Home() {
  const { t } = useT();
  const { cards, ready } = useCards();
  const [, setLocation] = useLocation();

  if (!ready) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-full">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
        {cards.length === 0 ? (
          <div
            className="rounded-3xl border border-border bg-card p-10 max-w-sm w-full flex flex-col items-center gap-4 shadow-sm"
          >
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
              <Inbox size={28} className="text-muted-foreground" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">{t("empty.no_cards")}</p>
              <p className="text-sm text-muted-foreground mt-1">{t("empty.no_cards_sub")}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-w-sm w-full">
            <p className="text-muted-foreground text-sm">
              ← {t("app.subtitle")}
            </p>
          </div>
        )}

        <button
          onClick={() => setLocation("/marketplace")}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity"
        >
          <Store size={18} />
          {t("marketplace.button")}
        </button>
      </div>
    </Layout>
  );
}
