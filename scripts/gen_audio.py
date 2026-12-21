"""Озвучка названий букв для 15 колод (gTTS).

Читает колоды из artifacts/web/public/decks, для каждой карточки берёт поле
back вида "ei · mela" и синтезирует "Ei, mela." на языке колоды.
Файл: artifacts/web/public/audio/demo-alphabet-<lang>-<letter>.mp3
Существующие файлы не перезаписываются, поэтому повторный запуск безопасен.
"""
import json
import os
import sys
import time

from gtts import gTTS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DECKS = os.path.join(ROOT, "artifacts", "web", "public", "decks")
OUT = os.path.join(ROOT, "artifacts", "web", "public", "audio")

# колода -> код языка (код колоды совпадает с языком озвучки, кроме sh)
DECKS_TO_VOICE = [
    ("alfabeto-ingles-pt", "pt"),
    ("englisches-alphabet", "de"),
    ("alphabet-anglais", "fr"),
    ("eigo-no-arufabetto", "ja"),
    ("ingiliz-alfabesi", "tr"),
    ("alfabeto-inglese", "it"),
    ("alfabet-angielski", "pl"),
    ("engels-alfabet", "nl"),
    ("alfabetul-englez", "ro"),
    ("angliyskiy-alfavit", "ru"),
    ("al-abjadiya-al-injliziya", "ar"),
    ("engleska-abeceda", "sh"),
    ("aggliko-alfavito", "el"),
    ("anglicka-abeceda", "cs"),
    ("angol-abece", "hu"),
]

TTS_LANG = {"sh": "hr"}


def say_text(back: str) -> str:
    parts = [p.strip() for p in back.split("·")]
    letter = parts[0]
    word = parts[1] if len(parts) > 1 else ""
    letter = letter[:1].upper() + letter[1:] if letter else letter
    return f"{letter}, {word}." if word else f"{letter}."


def main() -> int:
    os.makedirs(OUT, exist_ok=True)
    made = skipped = failed = 0
    for deck, lang in DECKS_TO_VOICE:
        path = os.path.join(DECKS, deck + ".json")
        data = json.load(open(path, encoding="utf-8"))
        tts_lang = TTS_LANG.get(lang, lang)
        for index, card in enumerate(data["cards"]):
            letter = card.get("id", "").split("-")[-1] or chr(ord("a") + index)
            target = os.path.join(OUT, f"demo-alphabet-{lang}-{letter}.mp3")
            if os.path.exists(target) and os.path.getsize(target) > 2000:
                skipped += 1
                continue
            text = say_text(card["back"])
            ok = False
            for attempt in range(4):
                try:
                    tmp = target + ".part"
                    gTTS(text=text, lang=tts_lang, slow=False).save(tmp)
                    if os.path.getsize(tmp) > 2000:
                        os.replace(tmp, target)
                        made += 1
                        ok = True
                        break
                except Exception as exc:  # noqa: BLE001
                    print(f"{lang}-{letter} attempt {attempt + 1}: {exc}", flush=True)
                    time.sleep(2 * (attempt + 1))
            if not ok:
                failed += 1
                print(f"FAILED {lang}-{letter} :: {text}", flush=True)
    print(f"made={made} skipped={skipped} failed={failed}", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
