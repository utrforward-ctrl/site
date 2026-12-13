# -*- coding: utf-8 -*-
# Разовая правка сайта (удаляется после применения): подпись прогресса
# под «Помню» (scheduleLabel: «+1 дн.» и т.п.) переводится на 21 язык.
import json
import os
import re

def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()

def write(path, src):
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write(src)

changed = []

KEYS = ["review.next_1d", "review.next_4d", "review.next_25d", "review.next_120d", "review.next_365d"]

# Значения — в точности как в мобильном приложении (уже одобренные переводы).
V18 = {
    "pt": ["+1d", "+4d", "+25d", "+4 meses", "+1 ano"],
    "de": ["+1 T.", "+4 T.", "+25 T.", "+4 Mon.", "+1 Jahr"],
    "fr": ["+1 j", "+4 j", "+25 j", "+4 mois", "+1 an"],
    "ja": ["+1日", "+4日", "+25日", "+4ヶ月", "+1年"],
    "tr": ["+1g", "+4g", "+25g", "+4 ay", "+1 yıl"],
    "ko": ["+1일", "+4일", "+25일", "+4개월", "+1년"],
    "hi": ["+1दि", "+4दि", "+25दि", "+4 महीने", "+1 साल"],
    "it": ["+1g", "+4g", "+25g", "+4 mesi", "+1 anno"],
    "pl": ["+1d", "+4d", "+25d", "+4 mies.", "+1 rok"],
    "uk": ["+1д", "+4д", "+25д", "+4 міс.", "+1 рік"],
    "nl": ["+1d", "+4d", "+25d", "+4 mnd", "+1 jaar"],
    "ro": ["+1z", "+4z", "+25z", "+4 luni", "+1 an"],
    "ar": ["+1ي", "+4ي", "+25ي", "+4 أشهر", "+1 سنة"],
    "sh": ["+1d", "+4d", "+25d", "+4 mes.", "+1 god."],
    "el": ["+1η", "+4η", "+25η", "+4 μήν.", "+1 έτος"],
    "cs": ["+1d", "+4d", "+25d", "+4 měs.", "+1 rok"],
    "sv": ["+1d", "+4d", "+25d", "+4 mån", "+1 år"],
    "hu": ["+1n", "+4n", "+25n", "+4 hó", "+1 év"],
}
V3 = {
    "ru": ["+1 дн.", "+4 дн.", "+25 дн.", "+4 мес.", "+1 год"],
    "en": ["+1d", "+4d", "+25d", "+4mo", "+1yr"],
    "es": ["+1d", "+4d", "+25d", "+4 mes.", "+1 año"],
}

# ---------- 1) srs.ts: scheduleLabel принимает t ----------
p = "artifacts/web/src/lib/srs.ts"
src = read(p)
pat = re.compile(r"export function scheduleLabel\(rememberCount: number\): string \{.*?\n\}", re.DOTALL)
assert len(pat.findall(src)) == 1, "srs.ts: anchor scheduleLabel not found"
new_fn = (
    "export function scheduleLabel(rememberCount: number, t: (key: string) => string): string {\n"
    "  // Подпись прогресса под кнопкой «Помню» переводится (ключи review.next_*).\n"
    "  const keys = [\"review.next_1d\", \"review.next_4d\", \"review.next_25d\", \"review.next_120d\", \"review.next_365d\"];\n"
    "  return t(keys[Math.min(rememberCount, keys.length - 1)]);\n"
    "}"
)
src = pat.sub(new_fn, src, count=1)
write(p, src)
changed.append("srs.ts")

# ---------- 2) все вызовы scheduleLabel(...) получают t ----------
call_pat = re.compile(r"scheduleLabel\(([^()]*?)\)")
root = "artifacts/web/src"
for dirpath, dirnames, filenames in os.walk(root):
    for fn in filenames:
        if not fn.endswith((".ts", ".tsx")):
            continue
        fp = os.path.join(dirpath, fn).replace("\\", "/")
        if fp == "artifacts/web/src/lib/srs.ts":
            continue
        src = read(fp)
        if "scheduleLabel(" not in src:
            continue
        new_src, n = call_pat.subn(lambda m: "scheduleLabel(" + m.group(1) + ", t)", src)
        assert n >= 1, (fp, "no calls")
        write(fp, new_src)
        changed.append(fp + " (calls=" + str(n) + ")")

# ---------- 3) i18n.tsx: 5 ключей ru/en/es ----------
p = "artifacts/web/src/lib/i18n.tsx"
src = read(p)
m = re.search(r"^[ \t]*\"review\.remember_repeat_hint\":.*$", src, re.MULTILINE)
assert m, "i18n.tsx: anchor review.remember_repeat_hint not found"
lines = []
for idx, key in enumerate(KEYS):
    lines.append("  \"" + key + "\": { ru: " + json.dumps(V3["ru"][idx], ensure_ascii=False)
                 + ", en: " + json.dumps(V3["en"][idx], ensure_ascii=False)
                 + ", es: " + json.dumps(V3["es"][idx], ensure_ascii=False) + " },")
src = src[:m.end()] + "\n" + "\n".join(lines) + src[m.end():]
write(p, src)
changed.append("i18n.tsx +5 keys")

# ---------- 4) i18n-extra-7.ts: 5 ключей x 18 языков ----------
p = "artifacts/web/src/lib/i18n-extra-7.ts"
src = read(p)
for lang in ["pt", "de", "fr", "ja", "tr", "ko", "hi", "it", "pl", "uk", "nl", "ro", "ar", "sh", "el", "cs", "sv", "hu"]:
    marker = "\n  \"" + lang + "\": {"
    assert src.count(marker) == 1, (lang, "marker not found")
    i = src.index(marker)
    j = src.index("\n  },", i)
    add = ""
    for idx, key in enumerate(KEYS):
        add += "\n    \"" + key + "\": " + json.dumps(V18[lang][idx], ensure_ascii=False) + ","
    src = src[:j] + add + src[j:]
write(p, src)
changed.append("i18n-extra-7.ts +90 keys")

print("SITE FIXES2 OK:", "; ".join(changed))
