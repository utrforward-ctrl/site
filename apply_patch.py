import io, sys

def patch(path, replacements):
    with io.open(path, encoding="utf-8") as f:
        s = f.read()
    for old, new in replacements:
        if old not in s:
            print("MISSING in %s: %r" % (path, old[:90]))
            sys.exit(1)
        if s.count(old) != 1:
            print("AMBIGUOUS in %s (%d matches): %r" % (path, s.count(old), old[:90]))
            sys.exit(1)
        s = s.replace(old, new)
    with io.open(path, "w", encoding="utf-8") as f:
        f.write(s)
    print("patched %s" % path)

# --- session.tsx: build the frozen queue only after the first sync merged
# fresh server data (ready flag), not from the offline cache. ---
patch("artifacts/web/src/pages/session.tsx", [
    (
        "const { cards, draft, saveDraft, plan, updateCard, deleteCard, recordReview, addBlankCard } = useCards();",
        "const { cards, ready, draft, saveDraft, plan, updateCard, deleteCard, recordReview, addBlankCard } = useCards();",
    ),
    (
        "    // For regular decks wait until cards are loaded\n"
        "    if (cards.length === 0 && !(params.deck === \"new\" && params.id)) return;\n",
        "    // For regular decks wait until the first sync has merged fresh server data\n"
        "    // (ready=false means cards came from the offline cache and can be stale:\n"
        "    // the frozen queue would keep already-reviewed cards and miss cards\n"
        "    // added from another device).\n"
        "    if (!(params.deck === \"new\" && params.id) && (!ready || cards.length === 0)) return;\n",
    ),
])

# --- CardsContext.tsx: localStorage quota errors must never abort a review
# or the sync pipeline (silent cache miss is recoverable, a throw is not). ---
patch("artifacts/web/src/contexts/CardsContext.tsx", [
    (
        "function saveLocal(cards: Card[], reviewedDays: string[], deletedIds: string[], clientUserId?: string) {\n"
        "  localStorage.setItem(userKey(LOCAL_KEY, clientUserId), JSON.stringify({ cards, reviewedDays, deletedIds }));\n"
        "}",
        "function saveLocal(cards: Card[], reviewedDays: string[], deletedIds: string[], clientUserId?: string) {\n"
        "  // Cache write only: on quota errors skip silently - data is recovered\n"
        "  // from the server, and a throw here would abort a review record.\n"
        "  try {\n"
        "    localStorage.setItem(userKey(LOCAL_KEY, clientUserId), JSON.stringify({ cards, reviewedDays, deletedIds }));\n"
        "  } catch {}\n"
        "}",
    ),
    (
        "  if (!queued.some(item => item.id === event.id)) {\n"
        "    localStorage.setItem(queueKey, JSON.stringify([...queued, event]));\n"
        "  }",
        "  if (!queued.some(item => item.id === event.id)) {\n"
        "    try {\n"
        "      localStorage.setItem(queueKey, JSON.stringify([...queued, event]));\n"
        "    } catch (err) {\n"
        "      console.warn(\"Review event queue not stored locally\", err);\n"
        "    }\n"
        "  }",
    ),
])
print("ALL PATCHES OK")
