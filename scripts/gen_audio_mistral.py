# Генератор озвучки колод голосом Mistral (voxtral-mini-tts-3-1).
# Запуск из песочницы рядом с этим скриптом. Нужен plan.json такого вида:
# [{"lang":"it","tts":"it","slug":"alfabeto-inglese","cards":[{"id":"it-a","letter":"a","file":"demo-alphabet-it-a.mp3","text":"Ei, mela."}]}]
# plan.json собирался из artifacts/web/public/decks/*.json: текст = back вида "ei · mela" -> "Ei, mela."
# На выходе: out/<lang>/*.mp3 и b64/<lang>.jsonl (base64 для git blobs).
# Переменные окружения: MISTRAL_API_KEY (обязательно), TTS_VOICE (по умолчанию en_paul_neutral),
# THREADS (по умолчанию 8; при 421/429 снижать до 3).
# Известные ограничения: язык "sh" API не принимает (400), использовать "hr"; guardrail иногда
# блокирует отдельные слова ("Mädchen", "lán") — тогда озвучивать с артиклем или переформулировать.
import base64, json, os, sys, time, threading, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "out")
B64 = os.path.join(ROOT, "b64")
VOICE = os.environ.get("TTS_VOICE", "en_paul_neutral")
KEY = os.environ["MISTRAL_API_KEY"]
ONLY = sys.argv[1:] if len(sys.argv) > 1 else None
N = int(os.environ.get("THREADS", "8"))

plan = json.load(open(os.path.join(ROOT, "plan.json"), encoding="utf-8"))
jobs = []
for deck in plan:
    if "error" in deck:
        continue
    if ONLY and deck["lang"] not in ONLY:
        continue
    lang = deck["lang"]
    os.makedirs(os.path.join(OUT, lang), exist_ok=True)
    os.makedirs(B64, exist_ok=True)
    for card in deck["cards"]:
        path = os.path.join(OUT, lang, card["file"])
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            continue
        jobs.append((lang, deck["tts"], card["file"], card["text"], path))

print("jobs:", len(jobs), flush=True)
lock = threading.Lock()
failed = []
done = [0]


def synth(job):
    lang, tts, name, text, path = job
    body = json.dumps({"model": "voxtral-mini-tts-3-1", "input": text, "voice": VOICE,
                       "language": tts}).encode()
    req = urllib.request.Request("https://api.mistral.ai/v1/audio/speech", data=body,
                                 headers={"Authorization": "Bearer " + KEY,
                                          "Content-Type": "application/json"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode())
            raw = base64.b64decode(data["audio_data"])
            if len(raw) < 1000:
                raise ValueError("too small")
            with open(path, "wb") as f:
                f.write(raw)
            with lock:
                done[0] += 1
                if done[0] % 25 == 0:
                    print("ok", done[0], flush=True)
            return
        except Exception as exc:
            if attempt == 3:
                with lock:
                    failed.append((lang, name, str(exc)[:160]))
            else:
                time.sleep(1.5 * (attempt + 1))


threads = [threading.Thread(target=synth, args=(j,)) for j in jobs]
for i in range(0, len(threads), N):
    batch = threads[i:i + N]
    for t in batch:
        t.start()
    for t in batch:
        t.join()

print("generated:", done[0], "failed:", len(failed), flush=True)
for f in failed[:10]:
    print("FAIL", f, flush=True)

for deck in plan:
    if "error" in deck or (ONLY and deck["lang"] not in ONLY):
        continue
    lang = deck["lang"]
    lines = []
    for card in deck["cards"]:
        path = os.path.join(OUT, lang, card["file"])
        if not os.path.exists(path):
            continue
        with open(path, "rb") as f:
            lines.append(json.dumps({"path": "artifacts/web/public/audio/" + card["file"],
                                     "file": card["file"],
                                     "id": card["id"],
                                     "b64": base64.b64encode(f.read()).decode()}))
    with open(os.path.join(B64, lang + ".jsonl"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print("packed", lang, len(lines), flush=True)
