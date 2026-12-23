// Постоянная ссылка на свежий APK приложения (GitHub Releases: всегда последний релиз, без логина).
// Ссылка на конкретный релиз APK (URL неизменяемый: кэш браузера/edge никогда не отдаст старый APK).
// ПРИ КАЖДОЙ НОВОЙ СБОРКЕ APK (тег apk-YYYYMMDD-HHMM в utrforward-ctrl/app) ОБНОВИТЬ ТЕГ ЗДЕСЬ и передеплоить сайт.
export const APP_APK_URL = "https://github.com/utrforward-ctrl/app/releases/download/apk-20261223-1941/uchebnoe.apk";

// Подпись кнопки скачивания на всех 21 языках сайта.
export const APP_DOWNLOAD_LABEL: Record<string, string> = {
  ru: "Скачать для Android",
  en: "Download for Android",
  es: "Descargar para Android",
  pt: "Baixar para Android",
  de: "Für Android herunterladen",
  fr: "Télécharger pour Android",
  ja: "Android向けにダウンロード",
  tr: "Android için indir",
  ko: "Android용 다운로드",
  hi: "Android के लिए डाउनलोड करें",
  it: "Scarica per Android",
  pl: "Pobierz na Androida",
  uk: "Завантажити для Android",
  nl: "Downloaden voor Android",
  ro: "Descarcă pentru Android",
  ar: "حمّل لنظام Android",
  sh: "Preuzmi za Android",
  el: "Λήψη για Android",
  cs: "Stáhnout pro Android",
  sv: "Ladda ner för Android",
  hu: "Letöltés Androidra",
};
