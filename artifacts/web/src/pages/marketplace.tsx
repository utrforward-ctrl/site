successfully downloaded text file (SHA: 86c54867fada42f77ec81aa1f87d1e57baf1a7b1)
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
// Родная озвучка прописана в самом JSON полем audioBack. У 15 колод это
// клипы Mistral, они лежат в artifacts/web/public/audio и раздаются через
// jsDelivr: публикация в R2 упирается в лимит сабреквестов воркера.
const DECK_LIST: { file: string; lang: string }[] = [
  { file: "alfabeto-ingles.json", lang: "es" },
  { file: "alfabeto-ingles-pt.json", lang: "pt" },
  { file: "englisches-alphabet.json", lang: "de" },
  { file: "alphabet-anglais.json", lang: "fr" },
  { file: "alfabeto-inglese.json", lang: "it" },
  { file: "engels-alfabet.json", lang: "nl" },
  { file: "alfabet-angielski.json", lang: "pl" },
  { file: "alfabetul-englez.json", lang: "ro" },
  { file: "angliyskiy-alfavit.json", lang: "ru" },
  { file: "angliiska-abetka.json", lang: "uk" },
  { file: "anglicka-abeceda.json", lang: "cs" },
  { file: "engleska-abeceda.json", lang: "sh" },
  { file: "angol-abece.json", lang: "hu" },
  { file: "aggliko-alfavito.json", lang: "el" },
  { file: "ingiliz-alfabesi.json", lang: "tr" },
  { file: "al-abjadiya-al-injliziya.json", lang: "ar" },
  { file: "angrezi-varnamala.json", lang: "hi" },
  { file: "eigo-no-arufabetto.json", lang: "ja" },
  { file: "yeongeo-alphabet.json", lang: "ko" },
  { file: "engelska-alfabetet.json", lang: "sv" },
  { file: "icao-phonetic-alphabet.json", lang: "en" },
];

const DECK_FILES = DECK_LIST.map((d) => d.file);

// Самоназвание языка носителей: Español, Deutsch, 日本語 и так далее.
const nativeName = (code: string) => LANGUAGES.find((l) => l.code === code)?.native ?? code;

// Ключ дедупликации — тот же, что в importCards (CardsContext).
const cardKey = (front: string, back: string) =>
  front.trim().toLowerCase() + "|||" + back.trim().toLowerCase();

// Аудио-ссылка живёт в тексте карточки — как в демо-колоде и в Excel-импорте.
const withAudio = (text: string, url?: string) => (url ? text + "\n" + url : text);

// Загрузка JSON колоды с повторами: на проде бывают разовые 504 от края.
const loadDeck = async (file: string): Promise<Deck> => {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(basePath + "/decks/" + file, { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return (await res.json()) as Deck;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError;
};

export default function Marketplace() {
  const { t, lang } = useT();
  const { cards, importCards } = useCards();
  const [decks, setDecks] = useState<(Deck | null)[]>(() => DECK_FILES.map(() => null));
  const [failed, setFailed] = useState<boolean[]>(() => DECK_FILES.map(() => false));

  // Подраздел маркетплейса по языку студента: по умолчанию — язык интерфейса.
  // Сюда же складываются будущие колоды (запись в DECK_LIST с lang).
  const [selLang, setSelLang] = useState<string>(lang);
  useEffect(() => setSelLang(lang), [lang]);
  const deckLangs = [...new Set(DECK_LIST.map((d) => d.lang))];

  useEffect(() => {
    let alive = true;
    DECK_FILES.forEach((file, i) => {
      // Три попытки: разовый таймаут сети или 5xx не должен убирать колоду с витрины.
      loadDeck(file)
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
      <div className="flex flex-col items-center justify-start min-h-full text-center px-6 py-10">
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

        {/* Выбор языка подраздела: по умолчанию язык интерфейса, нужная колода сразу сверху */}
        <div className="mt-8 flex flex-wrap justify-center gap-2 w-full max-w-md">
          {deckLangs.map((l) => (
            <button
              key={l}
              lang={l}
              onClick={() => setSelLang(l)}
              className={
                "px-3 py-1.5 rounded-full border text-xs font-medium transition-colors " +
                (l === selLang
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted/50")
              }
            >
              {nativeName(l)}
            </button>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-10 w-full max-w-md">
          {DECK_LIST.map((d, i) => ({ d, i })).filter((x) => x.d.lang === selLang).map(({ d, i }) => {
            const file = d.file;
            const deck = decks[i];
            const at = deck ? importedAt(deck) : null;
            return (
              <div key={file} className="flex flex-col items-center gap-3">
                {failed[i] ? (
                  <p className="text-sm text-red-400">{t("marketplace.error")}</p>
                ) : (
                  <>
                    <p className="text-lg font-medium text-foreground flex items-center gap-2">
                      {deck ? deck.name : "…"}
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">{t("marketplace.free")}</span>
                    </p>
                    <p className="text-xs text-muted-foreground -mt-1">{nativeName(d.lang)}</p>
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
