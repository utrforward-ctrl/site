# -*- coding: utf-8 -*-
# Разовые правки сайта (удаляется воркфлоу после применения).
import json

def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()

def write(path, src):
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(src)

changed = []

# ---------- 1) i18n-extra.ts: починка по-язычного слияния ----------
p = "artifacts/web/src/lib/i18n-extra.ts"
src = read(p)
old = """// Все дополнительные переводы одним словарём: код языка -> ключ -> строка.
export const EXTRA_TRANSLATIONS: Record<string, Record<string, string>> = Object.assign(
  {},
  EXTRA_1,
  EXTRA_2,
  EXTRA_3,
  EXTRA_4,
  EXTRA_5,
  EXTRA_6,
  EXTRA_7
);"""
new = """// Все дополнительные переводы одним словарём: код языка -> ключ -> строка.
// ВАЖНО: порции пересекаются по языкам (EXTRA_7 добавляет ключи «зеркала» к 18
// языкам из EXTRA_1..6), поэтому сливаем по-язычно, а не заменой целых блоков.
const EXTRA_PARTS: Record<string, Record<string, string>>[] = [
  EXTRA_1, EXTRA_2, EXTRA_3, EXTRA_4, EXTRA_5, EXTRA_6, EXTRA_7,
];
const extraMerged: Record<string, Record<string, string>> = {};
for (const part of EXTRA_PARTS) {
  for (const lang of Object.keys(part)) {
    extraMerged[lang] = Object.assign({}, extraMerged[lang], part[lang]);
  }
}
export const EXTRA_TRANSLATIONS: Record<string, Record<string, string>> = extraMerged;"""
assert src.count(old) == 1, "i18n-extra.ts anchor"
src = src.replace(old, new)
write(p, src)
changed.append(p)

# ---------- 2) i18n.tsx: новый ключ ru/en/es ----------
p = "artifacts/web/src/lib/i18n.tsx"
src = read(p)
old = '  "review.remember": { ru: "Помню", en: "Remember", es: "Recuerdo" },'
new = old + "\n" + '  "review.remember_repeat_hint": { ru: "Кнопка не изменяет прогресс при повторном нажатии в одной сессии.", en: "The button does not change progress when pressed again in the same session.", es: "El botón no cambia el progreso al pulsarlo de nuevo en la misma sesión." },'
assert src.count(old) == 1, "i18n.tsx anchor"
src = src.replace(old, new)
write(p, src)
changed.append(p)

# ---------- 3) i18n-extra-7.ts: +18 языков ----------
HINT = {
  "pt": "O botão não altera o progresso ao ser pressionado novamente na mesma sessão.",
  "de": "Die Schaltfläche ändert den Fortschritt bei erneutem Drücken in derselben Sitzung nicht.",
  "fr": "Le bouton ne modifie pas la progression lorsqu'il est pressé à nouveau dans la même session.",
  "ja": "同じセッションで再度押しても、ボタンは進捗を変更しません。",
  "tr": "Düğme, aynı oturumda tekrar basıldığında ilerlemeyi değiştirmez.",
  "ko": "같은 세션에서 다시 눌러도 버튼은 진행률을 변경하지 않습니다.",
  "hi": "एक ही सत्र में दोबारा दबाने पर बटन प्रगति नहीं बदलता।",
  "it": "Il pulsante non modifica i progressi quando viene premuto di nuovo nella stessa sessione.",
  "pl": "Przycisk nie zmienia postępu po ponownym naciśnięciu w tej samej sesji.",
  "uk": "Кнопка не змінює прогрес при повторному натисканні в одній сесії.",
  "nl": "De knop verandert de voortgang niet als je hem in dezelfde sessie opnieuw indrukt.",
  "ro": "Butonul nu modifică progresul când este apăsat din nou în aceeași sesiune.",
  "ar": "لا يغيّر الزر التقدم عند الضغط عليه مجددًا في نفس الجلسة.",
  "sh": "Dugme ne menja napredak kada se ponovo pritisne u istoj sesiji.",
  "el": "Το κουμπί δεν αλλάζει την πρόοδο όταν πατιέται ξανά στην ίδια συνεδρία.",
  "cs": "Tlačítko při opakovaném stisknutí ve stejné relaci průběh nemění.",
  "sv": "Knappen ändrar inte framstegen när den trycks igen i samma session.",
  "hu": "A gomb nem módosítja a haladást, ha ugyanabban a munkamenetben újra megnyom¡.",
}
p = "artifacts/web/src/lib/i18n-extra-7.ts"
src = read(p)
for lang in ["pt", "de", "fr", "ja", "tr", "ko", "hi", "it", "pl", "uk", "nl", "ro", "ar", "sh", "el", "cs", "sv", "hu"]:
    marker = "\n  " + lang + ": {"
    assert src.count(marker) == 1, ("extra-7 marker", lang)
    i = src.index(marker)
    j = src.index("\n  },", i)
    line = '\n    "review.remember_repeat_hint": ' + json.dumps(HINT[lang], ensure_ascii=False) + ","
    src = src[:j] + line + src[j:]
write(p, src)
changed.append(p)

# ---------- 4) session.tsx: «Не помню» в конец сессии + «Помню» раз за сессию ----------
p = "artifacts/web/src/pages/session.tsx"
src = read(p)

old_s1 = """  const mirror = useMirror();
  const mirrorUsedRef = useRef(false);
  const [blockedToast, setBlockedToast] = useState(false);
  const blockedTimerRef = useRef<number | null>(null);
  const showBlocked = useCallback(() => {
    setBlockedToast(true);
    if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
    blockedTimerRef.current = window.setTimeout(() => setBlockedToast(false), 3000);
  }, []);"""
new_s1 = """  const mirror = useMirror();
  const mirrorUsedRef = useRef(false);
  // «Помню» учитывается один раз за сессию; «Не помню» возвращает карточку в конец сессии (тоже один раз).
  const rememberedRef = useRef<Set<string>>(new Set());
  const requeuedRef = useRef<Set<string>>(new Set());
  const [blockedToast, setBlockedToast] = useState(false);
  const blockedTimerRef = useRef<number | null>(null);
  const [repeatToast, setRepeatToast] = useState(false);
  const repeatTimerRef = useRef<number | null>(null);
  const showRepeatToast = useCallback(() => {
    setBlockedToast(false);
    if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
    setRepeatToast(true);
    if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
    repeatTimerRef.current = window.setTimeout(() => setRepeatToast(false), 3000);
  }, []);
  const showBlocked = useCallback(() => {
    setRepeatToast(false);
    if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
    setBlockedToast(true);
    if (blockedTimerRef.current) window.clearTimeout(blockedTimerRef.current);
    blockedTimerRef.current = window.setTimeout(() => setBlockedToast(false), 3000);
  }, []);"""

old_s2 = """    sessionKeyRef.current = paramKey;

    let ids: string[];"""
new_s2 = """    sessionKeyRef.current = paramKey;
    rememberedRef.current = new Set();
    requeuedRef.current = new Set();

    let ids: string[];"""

old_s3 = """  const handleRemember = useCallback(() => {
    if (!card) return;
    if (mirror) mirrorUsedRef.current = true;
    if (!isBrowseMode && !mirror) {
      const patch = applyRemember(card);
      recordReview(card.id, patch);
    }
    setSessionStats(s => ({ ...s, remember: s.remember + 1 }));
    goNext();
  }, [card, isBrowseMode, mirror, recordReview, goNext]);"""
new_s3 = """  const handleRemember = useCallback(() => {
    if (!card) return;
    if (rememberedRef.current.has(card.id)) {
      // Повторное «Помню» в той же сессии прогресс не меняет.
      showRepeatToast();
      return;
    }
    rememberedRef.current.add(card.id);
    if (mirror) mirrorUsedRef.current = true;
    if (!isBrowseMode && !mirror) {
      const patch = applyRemember(card);
      recordReview(card.id, patch);
    }
    setSessionStats(s => ({ ...s, remember: s.remember + 1 }));
    goNext();
  }, [card, isBrowseMode, mirror, recordReview, goNext, showRepeatToast]);"""

old_s4 = """  const handleForget = useCallback(() => {
    if (!card) return;
    if (mirror) mirrorUsedRef.current = true;
    if (!isBrowseMode && !mirror) {
      const patch = applyForget(card);
      recordReview(card.id, patch);
    }
    setSessionStats(s => ({ ...s, forget: s.forget + 1 }));
    goNext();
  }, [card, isBrowseMode, mirror, recordReview, goNext]);"""
new_s4 = """  const handleForget = useCallback(() => {
    if (!card) return;
    if (mirror) mirrorUsedRef.current = true;
    if (!isBrowseMode && !mirror) {
      const patch = applyForget(card);
      recordReview(card.id, patch);
      // «Не помню»: карточка переносится в конец этой же сессии и показывается в конце (один раз за сессию).
      if (!isNewFlow && !requeuedRef.current.has(card.id)) {
        requeuedRef.current.add(card.id);
        setSessionIds(prev => [...prev, card.id]);
        setSessionStats(s => ({ ...s, forget: s.forget + 1 }));
        setIndex(i => i + 1);
        return;
      }
    }
    setSessionStats(s => ({ ...s, forget: s.forget + 1 }));
    goNext();
  }, [card, isBrowseMode, mirror, isNewFlow, recordReview, goNext]);"""

old_s5 = """        {/* Mirror: подсказка при попытке редактирования */}
        {blockedToast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm text-center shadow-lg max-w-[90vw]"
            data-testid="mirror-blocked-toast"
          >
            {t("mirror.readonly_hint")}
          </div>
        )}"""
new_s5 = old_s5 + """
        {/* Повторное «Помню» в той же сессии прогресс не меняет */}
        {repeatToast && (
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl border border-primary/30 bg-primary/10 text-primary text-sm text-center shadow-lg max-w-[90vw]"
            data-testid="remember-repeat-toast"
          >
            {t("review.remember_repeat_hint")}
          </div>
        )}"""

for old, new in [(old_s1, new_s1), (old_s2, new_s2), (old_s3, new_s3), (old_s4, new_s4), (old_s5, new_s5)]:
    assert src.count(old) == 1, ("session.tsx anchor", old[:60])
    src = src.replace(old, new)
write(p, src)
changed.append(p)

print("SITE FIXES OK:", ", ".join(changed))
