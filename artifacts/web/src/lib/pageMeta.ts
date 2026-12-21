import type { Language } from "./i18n";

// Заголовок вкладки браузера (document.title) и описание сайта (meta description)
// для каждого языка интерфейса. Бренд LingHammer не переводится.
// Юридические страницы (/terms, /privacy) всегда на английском — их обслуживает отдельная ветка в App.tsx.
export const PAGE_META: Record<Language, { title: string; description: string }> = {
  ru: {
    title: "LingHammer — языковые карточки и интервальное повторение",
    description: "Учите слова и фразы с LingHammer. Создавайте карточки с озвучкой, собирайте колоды и повторяйте их по расписанию.",
  },
  en: {
    title: "LingHammer — Language Flashcards & Spaced Repetition",
    description: "Learn words and phrases with LingHammer. Create flashcards with audio, build decks, and review them on a smart schedule.",
  },
  es: {
    title: "LingHammer — tarjetas de idiomas y repetición espaciada",
    description: "Aprende palabras y frases con LingHammer. Crea tarjetas con audio, arma mazos y repásalos según un calendario inteligente.",
  },
  pt: {
    title: "LingHammer — cartões de idiomas e repetição espaçada",
    description: "Aprenda palavras e frases com o LingHammer. Crie cartões com áudio, monte baralhos e revise-os em um cronograma inteligente.",
  },
  de: {
    title: "LingHammer — Sprachlernkarten und Spaced Repetition",
    description: "Lerne Wörter und Sätze mit LingHammer. Erstelle Karteikarten mit Audio, baue Stapel und wiederhole sie nach einem cleveren Zeitplan.",
  },
  fr: {
    title: "LingHammer — cartes de langue et répétition espacée",
    description: "Apprenez des mots et des phrases avec LingHammer. Créez des cartes avec audio, constituez des paquets et révisez-les selon un planning intelligent.",
  },
  ja: {
    title: "LingHammer — 言語フラッシュカードと間隔反復",
    description: "LingHammerで単語とフレーズを学びましょう。音声付きカードを作り、デッキを組んで、スマートなスケジュールで復習できます。",
  },
  tr: {
    title: "LingHammer — dil bilgi kartları ve aralıklı tekrar",
    description: "LingHammer ile kelime ve cümle öğrenin. Sesli kartlar oluşturun, deste kurun ve akıllı bir programa göre tekrar edin.",
  },
  ko: {
    title: "LingHammer — 언어 플래시카드와 간격 반복 학습",
    description: "LingHammer로 단어와 문장을 배워 보세요. 오디오가 있는 카드를 만들고, 덱을 구성하고, 스마트한 일정에 따라 복습하세요.",
  },
  hi: {
    title: "LingHammer — भाषा के फ्लैश कार्ड और अंतराल दोहराव",
    description: "LingHammer से शब्द और वाक्य सीखें। आवाज़ वाले कार्ड बनाइए, डेक बनाकर स्मार्ट प्रोग्राम के अनुसार दोहराएं।",
  },
  it: {
    title: "LingHammer — flashcard di lingue e ripetizione spaziata",
    description: "Impara parole e frasi con LingHammer. Crea flashcard con audio, costruisci mazzi e ripetili secondo una schedulazione intelligente.",
  },
  pl: {
    title: "LingHammer — fiszki językowe i powtórki interwałowe",
    description: "Ucz się słów i zwrotów z LingHammer. Twórz fiszki z audio, układaj talie i powtarzaj je według inteligentnego harmonogramu.",
  },
  uk: {
    title: "LingHammer — мовні картки та інтервальне повторення",
    description: "Вивчайте слова та фрази з LingHammer. Створюйте картки зі звуком, збирайте колоди та повторюйте їх за розумним розкладом.",
  },
  nl: {
    title: "LingHammer — taalleerkaarten en spaced repetition",
    description: "Leer woorden en zinnen met LingHammer. Maak leerkaarten met audio, bouw decks en herhaal ze volgens een slim schema.",
  },
  ro: {
    title: "LingHammer — carduri de limbi străine și repetiție spațiată",
    description: "Învață cuvinte și expresii cu LingHammer. Creează carduri cu audio, construiește pachete și revizuiește-le după un program inteligent.",
  },
  ar: {
    title: "LingHammer — بطاقات اللغة والتكرار المتباعد",
    description: "تعلّم الكلمات والعبارات مع LingHammer. أنشئ بطاقات بالصوت، ابنِ حزمًا وراجعها وفق جدول ذكي.",
  },
  sh: {
    title: "LingHammer — jezičke kartice i razmaknuto ponavljanje",
    description: "Uči reči i fraze uz LingHammer. Pravi kartice sa zvukom, slaži špilove i ponavljaj ih po pametnom rasporedu.",
  },
  el: {
    title: "LingHammer — κάρτες γλωσσών και επανάληψη με διαστήματα",
    description: "Μάθε λέξεις και φράσεις με το LingHammer. Δημιούργησε κάρτες με ήχο, φτιάξε στοίβες και επανάλαβέ τις βάσει έξυπνου προγράμματος.",
  },
  cs: {
    title: "LingHammer — jazykové kartičky a rozložené opakování",
    description: "Učte se slova a fráze s LingHammer. Vytvářejte kartičky se zvukem, skládejte balíčky a opakujte je podle chytrého rozvrhu.",
  },
  sv: {
    title: "LingHammer — språkkort och fördelad repetition",
    description: "Lär dig ord och fraser med LingHammer. Skapa kort med ljud, bygg högar och repetera dem enligt ett smart schema.",
  },
  hu: {
    title: "LingHammer — nyelvi kártyák és időzített ismétlés",
    description: "Tanulj szavakat és kifejezéseket a LingHammerrel. Készíts hangos kártyákat, állíts össze paklikat, és ismételd őket okos ütemezés szerint.",
  },
};
