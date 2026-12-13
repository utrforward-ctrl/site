import { useT } from "@/lib/i18n";
import { Layout } from "@/components/layout";
import { Download } from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Marketplace() {
  const { t } = useT();
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
        <h1 className="text-2xl font-semibold text-foreground">{t("marketplace.title")}</h1>
        <p className="text-sm text-muted-foreground mt-3 max-w-md">{t("marketplace.deck_desc")}</p>
        <a
          href={`${basePath}/decks/alfabeto-ingles.json`}
          download="alfabeto-ingles.json"
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity"
        >
          <Download size={18} />
          {t("marketplace.download")}
        </a>
      </div>
    </Layout>
  );
}
