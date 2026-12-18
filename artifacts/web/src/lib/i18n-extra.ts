// Индекс дополнительных переводов: объединяет 15 порций и содержит заголовки Clerk (вход/регистрация).
import { EXTRA_1 } from "./i18n-extra-1";
import { EXTRA_2 } from "./i18n-extra-2";
import { EXTRA_3 } from "./i18n-extra-3";
import { EXTRA_4 } from "./i18n-extra-4";
import { EXTRA_5 } from "./i18n-extra-5";
import { EXTRA_6 } from "./i18n-extra-6";
import { EXTRA_7 } from "./i18n-extra-7";
import { EXTRA_8 } from "./i18n-extra-8";
import { EXTRA_9 } from "./i18n-extra-9";
import { EXTRA_10 } from "./i18n-extra-10";
import { EXTRA_11 } from "./i18n-extra-11";
import { EXTRA_12 } from "./i18n-extra-12";
import { EXTRA_13 } from "./i18n-extra-13";
import { EXTRA_14 } from "./i18n-extra-14";
import { EXTRA_15 } from "./i18n-extra-15";

// Все дополнительные переводы одним словарём: код языка -> ключ -> строка.
// ВАЖНО: порции пересекаются по языкам (EXTRA_7 добавляет ключи «зеркала» к 18
// языкам из EXTRA_1..6), поэтому сливаем по-язычно, а не заменой целых блоков.
const EXTRA_PARTS: Record<string, Record<string, string>>[] = [
  EXTRA_1, EXTRA_2, EXTRA_3, EXTRA_4, EXTRA_5, EXTRA_6, EXTRA_7, EXTRA_8, EXTRA_9, EXTRA_10, EXTRA_11, EXTRA_12, EXTRA_13, EXTRA_14, EXTRA_15,
];
const extraMerged: Record<string, Record<string, string>> = {};
for (const part of EXTRA_PARTS) {
  for (const lang of Object.keys(part)) {
    extraMerged[lang] = Object.assign({}, extraMerged[lang], part[lang]);
  }
}
export const EXTRA_TRANSLATIONS: Record<string, Record<string, string>> = extraMerged;

export interface ClerkTitles {
  signInTitle: string;
  signInSubtitle: string;
  signUpTitle: string;
  signUpSubtitle: string;
}

// Заголовки и подзаголовки окна входа (Clerk) для всех 21 языков.
export const CLERK_TITLES: Record<string, ClerkTitles> = {
  ru: {
    signInTitle: "С возвращением",
    signInSubtitle: "Войдите в свой аккаунт",
    signUpTitle: "Создать аккаунт",
    signUpSubtitle: "Начните учиться прямо сейчас",
  },
  en: {
    signInTitle: "Welcome back",
    signInSubtitle: "Sign in to your account",
    signUpTitle: "Create account",
    signUpSubtitle: "Start learning right now",
  },
  es: {
    signInTitle: "Bienvenido de nuevo",
    signInSubtitle: "Inicia sesión en tu cuenta",
    signUpTitle: "Crear cuenta",
    signUpSubtitle: "Empieza a aprender ahora mismo",
  },
  pt: {
    signInTitle: "Bem-vindo de volta",
    signInSubtitle: "Entre na sua conta",
    signUpTitle: "Criar conta",
    signUpSubtitle: "Comece a aprender agora mesmo",
  },
  de: {
    signInTitle: "Willkommen zurück",
    signInSubtitle: "Melde dich bei deinem Konto an",
    signUpTitle: "Konto erstellen",
    signUpSubtitle: "Fang jetzt an zu lernen",
  },
  fr: {
    signInTitle: "Bon retour",
    signInSubtitle: "Connectez-vous à votre compte",
    signUpTitle: "Créer un compte",
    signUpSubtitle: "Commencez à apprendre dès maintenant",
  },
  ja: {
    signInTitle: "おかえりなさい",
    signInSubtitle: "アカウントにサインイン",
    signUpTitle: "アカウントを作成",
    signUpSubtitle: "今すぐ学び始めましょう",
  },
  tr: {
    signInTitle: "Tekrar hoş geldiniz",
    signInSubtitle: "Hesabınıza giriş yapın",
    signUpTitle: "Hesap oluştur",
    signUpSubtitle: "Hemen öğrenmeye başlayın",
  },
  ko: {
    signInTitle: "다시 오신 것을 환영합니다",
    signInSubtitle: "계정에 로그인",
    signUpTitle: "계정 만들기",
    signUpSubtitle: "지금 바로 학습을 시작하세요",
  },
  hi: {
    signInTitle: "वापस स्वागत है",
    signInSubtitle: "अपने खाते में साइन इन करें",
    signUpTitle: "खाता बनाएँ",
    signUpSubtitle: "अभी सीखना शुरू करें",
  },
  it: {
    signInTitle: "Bentornato",
    signInSubtitle: "Accedi al tuo account",
    signUpTitle: "Crea account",
    signUpSubtitle: "Inizia a imparare subito",
  },
  pl: {
    signInTitle: "Witaj ponownie",
    signInSubtitle: "Zaloguj się do swojego konta",
    signUpTitle: "Utwórz konto",
    signUpSubtitle: "Zacznij się uczyć już teraz",
  },
  uk: {
    signInTitle: "З поверненням",
    signInSubtitle: "Увійдіть у свій акаунт",
    signUpTitle: "Створити акаунт",
    signUpSubtitle: "Почніть учитися просто зараз",
  },
  nl: {
    signInTitle: "Welkom terug",
    signInSubtitle: "Log in op je account",
    signUpTitle: "Account aanmaken",
    signUpSubtitle: "Begin nu met leren",
  },
  ro: {
    signInTitle: "Bine ai revenit",
    signInSubtitle: "Conectează-te la contul tău",
    signUpTitle: "Creează cont",
    signUpSubtitle: "Începe să înveți chiar acum",
  },
  ar: {
    signInTitle: "مرحبًا بعودتك",
    signInSubtitle: "سجّل الدخول إلى حسابك",
    signUpTitle: "إنشاء حساب",
    signUpSubtitle: "ابدأ التعلم الآن",
  },
  sh: {
    signInTitle: "Dobro došli nazad",
    signInSubtitle: "Prijavite se na svoj račun",
    signUpTitle: "Kreirajte račun",
    signUpSubtitle: "Počnite učiti odmah",
  },
  el: {
    signInTitle: "Καλώς ορίσατε ξανά",
    signInSubtitle: "Συνδεθείτε στον λογαριασμό σας",
    signUpTitle: "Δημιουργία λογαριασμού",
    signUpSubtitle: "Ξεκινήστε να μαθαίνετε τώρα",
  },
  cs: {
    signInTitle: "Vítejte zpět",
    signInSubtitle: "Přihlaste se ke svému účtu",
    signUpTitle: "Vytvořit účet",
    signUpSubtitle: "Začněte se učit hned teď",
  },
  sv: {
    signInTitle: "Välkommen tillbaka",
    signInSubtitle: "Logga in på ditt konto",
    signUpTitle: "Skapa konto",
    signUpSubtitle: "Börja lära dig nu",
  },
  hu: {
    signInTitle: "Üdv újra",
    signInSubtitle: "Jelentkezz be a fiókodba",
    signUpTitle: "Fiók létrehozása",
    signUpSubtitle: "Kezdj el tanulni most",
  },
};
