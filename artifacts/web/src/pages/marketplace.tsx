import { useEffect, useState } from "react";
import { LANGUAGES, useT } from "@/lib/i18n";
import { useCards } from "@/contexts/CardsContext";
import { Layout } from "@/components/layout";
import { Download, CheckCircle2, ArrowDownToLine } from "lucide-react";
import { APP_APK_URL, APP_DOWNLOAD_LABEL } from "@/lib/downloadApp";
import type { Card } from "@/lib/srs";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

type DeckCard = {
  id: string;
  front: string;
  back: string;
  audioFront?: string;
  audioBack?: string;
  tags?: string[];
};

type Deck = {
  id: string;
  name: string;
  cardCount?: number;
  cards: DeckCard[];
};

// Колоды витрины. JSON-файлы лежат в public/decks, Vite копирует их в dist.
// Одна колода на каждый язык интерфейса, кроме английского: 20 колод.
// lang — код языка носителей, чтобы под названием показать самоназвание языка.
const DECK_LIST: { file: string; lang: string }[] = [
  { file: "alfabeto-ingles.json", lang: "es" },
  { file: "alfabeto-ingles-pt.json", lang: "pt" },
  { file: "englisches-alphabet.json", lang: "de" },
  { file: "alphabet-anglais.json", lang: "fr" },
  { file: "eigo-no-arufabetto.json", lang: "ja" },
  { file: "ingiliz-alfabesi.json", lang: "tr" },
  { file: "yeongeo-alphabet.json", lang: "ko" },
  { file: "angrezi-varnamala.json", lang: "hi" },
  { file: "alfabeto-inglese.json", lang: "it" },
  { file: "alfabet-angielski.json", lang: "pl" },
  { file: "angliiska-abetka.json", lang: "uk" },
  { file: "engels-alfabet.json", lang: "nl" },
  { file: "alfabetul-englez.json", lang: "ro" },
  { file: "angliyskiy-alfavit.json", lang: "ru" },
  { file: "al-abjadiya-al-injliziya.json", lang: "ar" },
  { file: "engleska-abeceda.json", lang: "sh" },
  { file: "aggliko-alfavito.json", lang: "el" },
  { file: "anglicka-abeceda.json", lang: "cs" },
  { file: "engelska-alfabetet.json", lang: "sv" },
  { file: "angol-abece.json", lang: "hu" },
];

const DECK_FILES = DECK_LIST.map((d) => d.file);

// Самоназвание языка носителей: Español, Deutsch, 日本語 и так далее.
const nativeName = (code: string) => LANGUAGES.find((l) => l.code === code)?.native ?? code;

// Ключ дедупликации — тот же, что в importCards (CardsContext).
const cardKey = (front: string, back: string) =>
  front.trim().toLowerCase() + "|||" + back.trim().toLowerCase();

// Аудио-ссылка живёт в тексте карточки — как в демо-колоде и в Excel-импорте.
const withAudio = (text: string, url?: string) => (url ? text + "\n" + url : text);

export default function Marketplace() {
  const { t, lang } = useT();
  const { cards, importCards } = useCards();
  const [decks, setDecks] = useState<(Deck | null)[]>(() => DECK_FILES.map(() => null));
  const [failed, setFailed] = useState<boolean[]>(() => DECK_FILES.map(() => false));

  useEffect(() => {
    let alive = true;
    DECK_FILES.forEach((file, i) => {
      fetch(basePath + "/decks/" + file)
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json() as Promise<Deck>;
        })
        .then((d) => {
          if (alive) setDecks((prev) => prev.map((p, j) => (j === i ? d : p)));
        })
        .catch(() => {
          if (alive) setFailed((prev) => prev.map((p, j) => (j === i ? true : p)));
        });
    });
    return () => {
      alive = false;
    };
  }, []);

  // Постоянная индикация: карточки колоды уже в базе аккаунта (данные
  // синхронизированы, поэтому отметка видна с любого устройства).
  // Дата скачивания — самая ранняя createdAt среди совпавших карточек.
  const importedAt = (deck: Deck) => {
    if (cards.length === 0) return null;
    const byKey = new Map(cards.map((c) => [cardKey(c.front, c.back), c.createdAt]));
    let min: number | null = null;
    for (const dc of deck.cards) {
      const created = byKey.get(cardKey(withAudio(dc.front, dc.audioFront), withAudio(dc.back, dc.audioBack)));
      if (created !== undefined && (min === null || created < min)) min = created;
    }
    return min;
  };

  const fmtDate = (ms: number) => {
    const d = new Date(ms);
    const p = (n: number) => String(n).padStart(2, "0");
    return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + p(d.getFullYear());
  };

  // «Скачать» загружает колоду в базу карточек аккаунта, а не выгружает файл.
  // Повторное нажатие не создаёт дубликатов: importCards сливает по front+back.
  const handleDownload = (deck: Deck) => {
    const now = Date.now();
    const incoming: Card[] = deck.cards.map((c, i) => ({
      id: (now + i).toString(36) + Math.random().toString(36).slice(2, 8),
      front: withAudio(c.front, c.audioFront),
      back: withAudio(c.back, c.audioBack),
      tags: c.tags ?? [],
      createdAt: now + i,
      reviewAt: now + i,
      rememberCount: 0,
      updatedAt: now + i,
    }));
    importCards(incoming);
  };

  return (
    <Layout>
      <div className="flex flex-col items-center justify-center h-full text-center px-6 py-16">
        <h1 className="text-2xl font-semibold text-foreground">{t("marketplace.title")}</h1>
        <p className="text-sm text-muted-foreground mt-3 max-w-md">{t("marketplace.deck_desc")}</p>

        {/* Мобильное приложение: скачать APK бесплатно */}
        <a
          href={APP_APK_URL}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-card text-foreground font-semibold hover:opacity-90 transition-opacity"
        >
          <ArrowDownToLine size={18} className="text-primary" />
          {APP_DOWNLOAD_LABEL[lang] ?? APP_DOWNLOAD_LABEL.en}
        </a>

        <div className="mt-10 flex flex-col gap-10 w-full max-w-md">
          {DECK_FILES.map((file, i) => {
            const deck = decks[i];
            const at = deck ? importedAt(deck) : null;
            return (
              <div key={file} className="flex flex-col items-center gap-3">
                {failed[i] ? (
                  <p className="text-sm text-red-400">{t("marketplace.error")}</p>
                ) : (
                  <>
                    <p className="text-lg font-medium text-foreground">{deck ? deck.name : "…"}</p>
                    <p className="text-xs text-muted-foreground -mt-1">{nativeName(DECK_LIST[i].lang)}</p>
                    <button
                      onClick={() => deck && handleDownload(deck)}
                      disabled={!deck}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      <Download size={18} />
                      {t("marketplace.download")}
                    </button>
                  </>
                )}

                {at !== null && (
                  <p className="inline-flex items-center gap-1.5 text-sm text-primary">
                    <CheckCircle2 size={15} />
                    {t("marketplace.imported_on").replace("{date}", fmtDate(at))}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
