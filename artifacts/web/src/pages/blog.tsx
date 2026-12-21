import { Link } from "wouter";
import { ArrowLeft, BookOpen } from "lucide-react";
import { useT } from "@/lib/i18n";
import { LANDING_TEXT } from "@/lib/landing-text";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

// Заглушка раздела «Блог»: сюда позже будут добавляться статьи.
export default function BlogPage() {
  const { t, lang } = useT();
  const L = (key: string): string => LANDING_TEXT[lang]?.[key] ?? LANDING_TEXT.ru[key] ?? key;
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="flex items-center gap-2.5 px-4 py-3 lg:px-6 border-b border-border">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <img src={`${basePath}/logo.svg`} alt="logo" className="w-8 h-8" />
          <span className="font-bold tracking-tight">{L("brand")}</span>
        </Link>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16">
        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-6">
          <BookOpen size={28} className="text-muted-foreground" />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold mb-5" style={{ letterSpacing: "-0.03em" }}>
          {L("blog.title")}
        </h1>
        <p className="text-muted-foreground max-w-md leading-relaxed mb-8">{L("blog.soon")}</p>
        <Link
          href="/"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-muted/50 transition-colors"
        >
          <ArrowLeft size={15} />
          {t("review.back_home")}
        </Link>
      </main>
    </div>
  );
}
