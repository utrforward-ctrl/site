import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { useCards } from "@/contexts/CardsContext";
import { Layout } from "@/components/layout";
import { useAuth } from "@clerk/react";
import { Check, CreditCard } from "lucide-react";

// Страница «Тарифы»: доступна из меню всем входящим пользователям.
// Кнопки оплаты появляются только когда продажа включена на сервере
// (app_config billing_enabled) — как и блок на экране истечения триала.
export default function Pricing() {
  const { t } = useT();
  const { plan } = useCards();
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

  const isPro = plan?.plan === "pro";

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
        <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center">
          <CreditCard size={26} className="text-primary" />
        </div>
        <h1 className="text-2xl font-semibold text-foreground mt-4">{t("nav.pricing")}</h1>
        <p className="text-sm text-muted-foreground mt-3 max-w-md">{t("pricing.subtitle")}</p>

        <ul className="mt-6 flex flex-col gap-2 text-sm text-foreground">
          {["pricing.b1", "pricing.b2", "pricing.b3"].map((k) => (
            <li key={k} className="flex items-center gap-2">
              <Check size={15} className="text-primary shrink-0" />
              {t(k)}
            </li>
          ))}
        </ul>

        {isPro ? (
          <p className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-primary">
            <Check size={16} />
            {t("pricing.current")}
          </p>
        ) : enabled === true ? (
          <div className="mt-8 flex flex-col gap-3 w-full max-w-xs">
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => startCheckout("monthly")}
              className="h-11 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy === "monthly" ? "…" : t("plan.sub_month")}
            </button>
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => startCheckout("yearly")}
              className="h-11 rounded-2xl border border-border bg-card text-foreground text-sm font-semibold transition-colors hover:bg-sidebar-accent disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {busy === "yearly" ? "…" : t("plan.sub_year")}
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary/15 text-primary">−50%</span>
            </button>
            {error && <p className="text-xs text-destructive">{t("pricing.err")}</p>}
          </div>
        ) : enabled === false ? (
          <p className="mt-8 text-sm text-muted-foreground">{t("pricing.disabled")}</p>
        ) : null}

        <p className="text-xs text-muted-foreground mt-6 max-w-md">{t("pricing.note")}</p>
      </div>
    </Layout>
  );
}
