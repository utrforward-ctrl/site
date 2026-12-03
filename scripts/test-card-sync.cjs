// Regression tests execute the actual providers with in-memory React, storage,
// and HTTP adapters. No accounts, database rows, or real network calls are used.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

function loadPureModule(file) {
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = new Module(file, module);
  mod._compile(compiled, file);
  return mod.exports;
}
const shared = loadPureModule(path.resolve("lib/card-sync/src/index.ts"));
const srs = loadPureModule(path.resolve("artifacts/web/src/lib/srs.ts"));
const accountSyncScope = loadPureModule(path.resolve("artifacts/web/src/contexts/accountSyncScope.js"));
const clone = value => JSON.parse(JSON.stringify(value));
const baseCard = {
  id: "test-card", front: "front", back: "back", tags: ["original"],
  createdAt: 10, reviewAt: 20, rememberCount: 0, updatedAt: 30,
};
async function settle() {
  for (let i = 0; i < 25; i++) await new Promise(resolve => setImmediate(resolve));
}

function harness(file, mobile, initialRemote, initialLocal, owner = "owner-a", legacyChoice) {
  let slots = [], cursor = 0, queued = false, mounted = true, output;
  const effects = [];
  const storage = new Map(initialLocal);
  const timers = new Map(), intervals = new Map();
  let timerId = 0, offline = false, currentUser = owner;
  let remote = clone(initialRemote);
  const calls = [];
  const warnings = [];
  const listeners = new Map();
  const props = { children: null, userId: owner };
  let confirmations = 0;
  const queueRender = () => {
    if (!queued && mounted) {
      queued = true;
      queueMicrotask(() => { queued = false; if (mounted) render(); });
    }
  };
  const react = {
    createContext: () => ({ Provider: "provider" }),
    createElement: (type, props) => ({ type, props }),
    useContext: () => {},
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
      return [slots[index], value => {
        const next = typeof value === "function" ? value(slots[index]) : value;
        if (next !== slots[index]) { slots[index] = next; queueRender(); }
      }];
    },
    useRef(value) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: value };
      return slots[index];
    },
    useEffect(fn, deps) {
      const index = cursor++;
      const previous = slots[index];
      if (!previous || !deps || deps.some((v, i) => v !== previous.deps[i])) {
        effects.push(() => {
          previous?.cleanup?.();
          const state = { deps, cleanup: undefined };
          slots[index] = state;
          state.cleanup = fn();
        });
      }
    },
    useCallback(fn, deps) {
      const index = cursor++;
      const previous = slots[index];
      if (!previous || deps.some((v, i) => v !== previous.deps[i])) slots[index] = { deps, value: fn };
      return slots[index].value;
    },
    useMemo(fn, deps) { return react.useCallback(fn, deps)(); },
  };
  const syncStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => { storage.set(key, value); },
    removeItem: key => { storage.delete(key); },
  };
  const asyncStorage = Object.fromEntries(Object.entries(syncStorage).map(([key, fn]) =>
    [key, async (...args) => fn(...args)]));
  const fetchMock = async (url, options = {}) => {
    if (offline) throw new Error("offline");
    const headers = options.headers;
    calls.push({ method: options.method ?? "GET", headers: clone(headers), body: options.body });
    if (headers["X-Client-User-Id"] !== currentUser || headers.Authorization !== `Bearer ${currentUser}`) {
      return { ok: false, status: 409 };
    }
    if (url.endsWith("/review-events")) return { ok: true, status: 200 };
    if (options.method === "PUT") {
      const incoming = JSON.parse(options.body);
      // Same helper and authoritative tie policy as the actual PUT /cards route.
      remote = shared.mergeSnapshots(remote, incoming, "first");
      return { ok: true, status: 200 };
    }
    return { ok: true, status: 200, json: async () => clone(remote) };
  };
  const mocks = {
    react,
    "react/jsx-runtime": { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    "react-native": {
      Platform: { OS: "android" },
      Alert: { alert: (_title, _message, buttons) => {
        confirmations++;
        if (legacyChoice === undefined) throw new Error("Legacy data must not be silently assigned");
        buttons[legacyChoice ? 1 : 0].onPress();
      } },
      AppState: { currentState: "active", addEventListener: (_, fn) => {
        listeners.set("app", fn); return { remove: () => listeners.delete("app") };
      } },
    },
    "@react-native-async-storage/async-storage": { __esModule: true, default: asyncStorage },
    "@/utils/api": { getApiBase: () => "/api" },
    "@/lib/srs": srs,
    "@workspace/card-sync": shared,
    "./accountSyncScope.js": accountSyncScope,
  };
  const source = fs.readFileSync(file, "utf8") +
    "\nexport { sameCards, mergeSnapshots, userKey };";
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    },
  }).outputText;
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  mod.require = name => {
    if (name in mocks) return mocks[name];
    throw new Error(`Unexpected dependency ${name}`);
  };
  const addEventListener = (name, fn) => listeners.set(name, fn);
  const removeEventListener = name => listeners.delete(name);
  const globals = {
    fetch: fetchMock, localStorage: syncStorage,
    setTimeout: fn => { const id = ++timerId; timers.set(id, fn); return id; },
    clearTimeout: id => timers.delete(id),
    setInterval: fn => { const id = ++timerId; intervals.set(id, fn); return id; },
    clearInterval: id => intervals.delete(id),
    window: { addEventListener, removeEventListener },
    document: { visibilityState: "visible", addEventListener, removeEventListener },
    console: { ...console, warn: message => warnings.push(message) },
  };
  const originals = Object.fromEntries(Object.keys(globals).map(key => [key, global[key]]));
  Object.assign(global, globals);
  mod._compile(compiled, file);
  mod.exports.setAuthTokenGetter(async () => currentUser);
  function render() {
    cursor = 0;
    output = mod.exports.CardsProvider(props);
    while (effects.length) effects.shift()();
  }
  render();
  return {
    api: mod.exports,
    get value() { return output.props.value; },
    get remote() { return remote; },
    storage, calls, warnings,
    get confirmations() { return confirmations; },
    replaceRemote(value) { remote = clone(value); },
    setOffline(value) { offline = value; },
    async poll() { for (const fn of [...intervals.values()]) await fn(); await settle(); },
    async debounce() { const pending = [...timers.entries()]; timers.clear(); for (const [, fn] of pending) fn(); await settle(); },
    switchAccount() { currentUser = "owner-b"; },
    unmount() {
      mounted = false;
      for (const slot of slots) slot?.cleanup?.();
    },
    restore() { Object.assign(global, originals); },
  };
}

async function run(mobile) {
  const checkpoints = [];
  const file = path.resolve(mobile
    ? "artifacts/mobile/contexts/CardsContext.tsx"
    : "artifacts/web/src/contexts/CardsContext.tsx");
  const initial = { cards: [clone(baseCard)], reviewedDays: [], deletedIds: [] };
  const newer = { ...baseCard, tags: ["offline-edit"], updatedAt: 40 };
  const local = mobile
    ? [["@cards_v1:owner-a", JSON.stringify([newer])]]
    : [["uchebnoe_cards_v2:owner-a", JSON.stringify({ ...initial, cards: [newer] })]];
  const h = harness(file, mobile, initial, local);
  try {
    await settle();
    assert.equal(h.value.ready, true);
    assert.deepEqual(h.remote.cards[0].tags, ["offline-edit"], "same-count edits must upload at startup");
    assert.equal(h.api.mergeSnapshots, shared.mergeSnapshots, "each provider must use the shared implementation");
    assert.equal(h.api.sameCards, shared.sameCards, "field equality must not be duplicated in providers");
    checkpoints.push(clone(h.remote));
    for (const patch of [
      { front: "remote-front" }, { back: "remote-back" },
      { tags: ["remote-tag"] }, { scenario: "remote-scenario" },
      { createdAt: 11 }, { reviewAt: 200 }, { rememberCount: 4 },
      { totalReviews: 12 }, { forgetCount: 3 }, { lastReviewAt: 100 },
      { lastReviewResult: "forget" }, { scenario: undefined },
    ]) {
      const card = { ...h.remote.cards[0], ...patch, updatedAt: h.remote.cards[0].updatedAt + 1 };
      h.replaceRemote({ ...h.remote, cards: [card] });
      await h.poll();
      for (const [key, value] of Object.entries(patch)) assert.deepEqual(h.value.cards[0][key], value);
      assert.equal(h.value.cards[0].updatedAt, card.updatedAt);
      checkpoints.push(clone(h.value.cards));
    }
    h.setOffline(true);
    h.value.updateCard(baseCard.id, { front: "edited offline", tags: ["queued"] });
    const review = mobile ? h.value.updateCard : h.value.recordReview;
    review(baseCard.id, { lastReviewResult: "remember", totalReviews: 13 });
    review(baseCard.id, { lastReviewResult: "forget", totalReviews: 14 });
    // Mobile's review screen records the day separately; web does it in recordReview.
    h.value.recordReviewDay();
    await settle();
    await h.debounce();
    const queueKey = mobile ? "@review_events_v1:owner-a" : "uchebnoe_review_events_v1:owner-a";
    assert.equal(JSON.parse(h.storage.get(queueKey)).length, 2, "consecutive offline reviews must not overwrite their queue");
    h.setOffline(false);
    await h.poll();
    assert.equal(h.storage.has(queueKey), false, "queued reviews must retry after recovery");
    assert.equal(h.remote.cards[0].front, "edited offline", "failed saves must retry");
    checkpoints.push(clone(h.remote));
    h.value.recordReviewDay();
    await settle();
    await h.debounce();
    assert.equal(h.remote.reviewedDays.length, 1, "review day must sync independently");
    checkpoints.push(clone(h.remote));
    h.value.deleteCard(baseCard.id);
    await settle();
    await h.debounce();
    assert.deepEqual(h.remote.cards, []);
    assert.ok(h.remote.deletedIds.includes(baseCard.id), "deletion must be durable");
    checkpoints.push(clone(h.remote));
    h.replaceRemote({ ...h.remote, cards: [clone(baseCard)] });
    await h.poll();
    assert.deepEqual(h.value.cards, [], "old snapshots must not resurrect deleted cards");
    assert.equal(h.api.sameCards([baseCard], [{ ...baseCard, scenario: "changed" }]), false);
    const added = mobile ? h.value.addCard({ front: "not-for-b" }) : h.value.addBlankCard();
    h.value.updateCard(added.id, { front: "not-for-b" });
    await settle();
    const before = h.calls.length;
    h.unmount();
    h.switchAccount();
    await h.debounce();
    await h.poll();
    assert.equal(h.calls.length, before, "unmount must cancel delayed account writes");
    assert.ok(![...h.storage.keys()].some(key => key.endsWith(":owner-b")));
    console.log(`${mobile ? "Mobile" : "Web"}: startup merge, all fields, offline retry, review days, deletions, account cancellation passed`);
  } finally { h.unmount(); h.restore(); }

  const b = harness(file, mobile, { cards: [], reviewedDays: [], deletedIds: [] }, local, "owner-b");
  try {
    await settle();
    await b.poll();
    assert.deepEqual(b.value.cards, [], "account B must not load account A's cached cards");
    assert.ok(b.calls.every(call => call.headers["X-Client-User-Id"] === "owner-b"));
  } finally { b.unmount(); b.restore(); }

  if (mobile) {
    for (const accepted of [false, true]) {
      const legacy = [["@cards_v1", JSON.stringify([baseCard])]];
      const recovery = harness(file, true, { cards: [], reviewedDays: [], deletedIds: [] }, legacy, "owner-a", accepted);
      try {
        await settle();
        assert.equal(recovery.confirmations, 1);
        assert.equal(recovery.remote.cards.length, accepted ? 1 : 0, "legacy recovery requires explicit confirmation");
        assert.equal(recovery.storage.get("@cards_v1"), JSON.stringify([baseCard]), "original legacy copy must remain untouched");
      } finally { recovery.unmount(); recovery.restore(); }
    }
    console.log("Mobile: legacy recovery consent and original-copy preservation passed");
  }
  return checkpoints;
}

function testSharedRules() {
  const patches = {
    id: "other-id", front: "changed", back: "changed", tags: ["changed"],
    scenario: "changed", createdAt: 11, reviewAt: 21, rememberCount: 1,
    totalReviews: 5, forgetCount: 2, lastReviewAt: 25,
    lastReviewResult: "manual", updatedAt: 31,
    futureField: { value: "preserved" },
  };
  for (const [key, value] of Object.entries(patches)) {
    assert.equal(shared.sameCards([baseCard], [{ ...baseCard, [key]: value }]), false, `compare ${key}`);
  }
  assert.equal(shared.sameCards([{ ...baseCard, scenario: "old" }], [baseCard]), false, "removed optional fields");
  const other = { ...baseCard, id: "other" };
  assert.equal(shared.sameCards([baseCard, other], [other, baseCard]), true, "card order is not a data change");
  assert.equal(shared.sameCards([baseCard], [baseCard, other]), false, "different counts");
  assert.equal(shared.sameCards([baseCard], [{ ...baseCard, tags: ["original", "extra"] }]), false);
  const stale = { ...baseCard, updatedAt: 29, front: "stale" };
  const tie = { ...baseCard, front: "tie" };
  assert.deepEqual(shared.mergeCards([baseCard], [stale], new Set()), [baseCard]);
  assert.deepEqual(shared.mergeCards([baseCard], [tie], new Set()), [tie], "client accepts server on ties");
  assert.deepEqual(shared.mergeCards([baseCard], [tie], new Set(), "first"), [baseCard], "server retains stored card on ties");
  assert.equal(shared.cardVersion({ reviewAt: 1, lastReviewAt: 2, updatedAt: 0 }), 0, "zero is an explicit version");
  assert.equal(shared.cardVersion({ reviewAt: 1, lastReviewAt: 2 }), 2);
  assert.equal(shared.cardVersion({ reviewAt: 1 }), 1);
  const legacy = { ...baseCard, updatedAt: undefined, lastReviewAt: 35 };
  assert.deepEqual(shared.mergeCards([baseCard], [legacy], new Set()), [legacy], "legacy review timestamp fallback");
  const reviewOnly = { ...baseCard, updatedAt: undefined, reviewAt: 36 };
  assert.deepEqual(shared.mergeCards([baseCard], [reviewOnly], new Set()), [reviewOnly], "legacy schedule fallback");
  const local = {
    cards: [baseCard, { ...other, updatedAt: 40 }, { ...baseCard, id: "local-only" }],
    reviewedDays: ["2026-01-02"], deletedIds: ["deleted-remote"],
  };
  const remote = {
    cards: [tie, { ...other, updatedAt: 39 }, { ...baseCard, id: "deleted-remote" }],
    reviewedDays: ["2026-01-01", "2026-01-02"], deletedIds: ["local-only"],
  };
  const before = clone({ local, remote });
  const expected = {
    cards: [tie, { ...other, updatedAt: 40 }],
    reviewedDays: ["2026-01-01", "2026-01-02"],
    deletedIds: ["deleted-remote", "local-only"],
  };
  assert.deepEqual(shared.mergeSnapshots(local, remote), expected, "merge content, days and both tombstone sources");
  assert.deepEqual({ local, remote }, before, "pure merge must not mutate inputs");
  assert.deepEqual(shared.mergeSnapshots(expected, remote), expected, "merge is idempotent");
  assert.equal(shared.sameSnapshots(expected, remote), false, "same count is not equality");
  assert.equal(shared.sameSnapshots(expected, {
    ...expected, cards: [...expected.cards].reverse(),
    reviewedDays: [...expected.reviewedDays].reverse(), deletedIds: [...expected.deletedIds].reverse(),
  }), true);
  assert.equal(shared.sameSnapshots(expected, { ...expected, deletedIds: ["unrelated", "local-only"] }), false);
  assert.equal(shared.sameSnapshots(expected, { ...expected, reviewedDays: ["2026-01-03", "2026-01-02"] }), false);
  assert.deepEqual(shared.mergeCards([baseCard], [{ ...baseCard, updatedAt: 999 }], new Set([baseCard.id])), []);
  console.log("Shared rules: every field, version fallbacks, ties, tombstones, snapshot equality and purity passed");
}

async function recoverySnapshot(mobile) {
  const file = path.resolve(mobile ? "artifacts/mobile/contexts/CardsContext.tsx" : "artifacts/web/src/contexts/CardsContext.tsx");
  const initial = {
    cards: [baseCard, { ...baseCard, id: "remote-edit" }, { ...baseCard, id: "remote-delete" }],
    reviewedDays: [], deletedIds: [],
  };
  const h = harness(file, mobile, initial, []);
  try {
    await settle();
    h.setOffline(true);
    h.value.updateCard(baseCard.id, { back: "offline-back", scenario: "offline-scenario", forgetCount: 7 });
    h.value.deleteCard("remote-edit");
    await settle();
    await h.debounce();
    const localCards = clone(h.value.cards);
    const server = {
      cards: [{ ...baseCard, id: "remote-edit", front: "concurrent remote edit", updatedAt: 500 },
        { ...baseCard, id: "new-remote", front: "new remote card", updatedAt: 500 }],
      reviewedDays: ["2026-01-03"], deletedIds: ["remote-delete"],
    };
    h.replaceRemote(server);
    h.setOffline(false);
    await h.poll();
    const expected = shared.mergeSnapshots(
      { cards: localCards, reviewedDays: [], deletedIds: ["remote-edit"] }, server,
    );
    assert.deepEqual(h.value.cards, expected.cards, "reconnect must retain offline edits and fetch remote additions");
    assert.deepEqual([...h.value.reviewedDays], expected.reviewedDays);
    assert.ok(shared.sameSnapshots(h.remote, expected), "server and client converge after reconnect");
    const actual = { cards: clone(h.value.cards), reviewedDays: [...h.value.reviewedDays], deletedIds: h.remote.deletedIds };
    const putsBefore = h.calls.filter(call => call.method === "PUT").length;
    await h.poll();
    assert.equal(h.calls.filter(call => call.method === "PUT").length, putsBefore, "no redundant writes after convergence");
    // Card ordering depends on which snapshot came first, not on platform.
    return {
      ...actual, cards: actual.cards.sort((a, b) => a.id.localeCompare(b.id)),
      deletedIds: [...actual.deletedIds].sort(),
    };
  } finally { h.unmount(); h.restore(); }
}

async function testServerMerge() {
  const handlers = new Map();
  const router = Object.fromEntries(["get", "put", "post"].map(method =>
    [method, (url, _auth, handler) => handlers.set(`${method} ${url}`, handler)]));
  const userDataTable = {};
  let stored = { cards: [clone(baseCard)], reviewedDays: ["2026-01-02"], deletedIds: ["old-deletion"] };
  const tx = {
    insert: table => ({
      values: value => ({
        onConflictDoNothing: async () => {},
        onConflictDoUpdate: async () => {
          assert.equal(table, userDataTable);
          stored = clone({ cards: value.cards, reviewedDays: value.reviewedDays, deletedIds: value.deletedIds });
        },
      }),
    }),
    select: () => ({
      from: () => ({
        where: () => ({
          for: async () => [],
          then: resolve => Promise.resolve([stored]).then(resolve),
        }),
      }),
    }),
  };
  const mocks = {
    express: { Router: () => router },
    "drizzle-orm": { eq: () => null },
    "@workspace/db": { db: { transaction: callback => callback(tx) }, usersTable: {}, userDataTable, reviewEventsTable: {} },
    "../middlewares/requireAuth": { requireAuth: () => {} },
    "@workspace/card-sync": shared,
  };
  const file = path.resolve("artifacts/api-server/src/routes/cards.ts");
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = new Module(file, module);
  mod.require = name => {
    if (name in mocks) return mocks[name];
    throw new Error(`Unexpected server dependency ${name}`);
  };
  mod._compile(compiled, file);
  const put = async snapshot => {
    let response;
    await handlers.get("put /cards")(
      { userId: "test-owner", get: () => "test-owner", body: snapshot },
      { json: value => { response = value; } },
    );
    assert.deepEqual(response, { ok: true }, "PUT response shape remains unchanged");
  };
  await put({
    cards: [{ ...baseCard, front: "losing-tie" }, { ...baseCard, id: "old-deletion", updatedAt: 999 }],
    reviewedDays: ["2026-01-01"], deletedIds: [],
  });
  assert.deepEqual(stored, {
    cards: [baseCard], reviewedDays: ["2026-01-01", "2026-01-02"], deletedIds: ["old-deletion"],
  }, "actual server handler retains stored card on ties and prevents resurrection");
  const newer = { ...baseCard, front: "newer", scenario: "server scenario", totalReviews: 5, updatedAt: 31 };
  await put({ cards: [newer], reviewedDays: [], deletedIds: [] });
  assert.deepEqual(stored.cards, [newer], "actual handler saves all fields of the newer card");
  await put({ cards: [newer], reviewedDays: [], deletedIds: [baseCard.id] });
  assert.deepEqual(stored.cards, []);
  assert.deepEqual(stored.deletedIds, ["old-deletion", baseCard.id]);
  console.log("Server handler: unchanged API, authoritative ties, all fields and durable deletions passed");
}

async function testImportedTags() {
  const stored = {
    ...baseCard, updatedAt: 5_000, rememberCount: 3, totalReviews: 12,
    forgetCount: 2, lastReviewAt: 15, lastReviewResult: "remember",
  };
  const initial = { cards: [stored], reviewedDays: ["2026-01-01"], deletedIds: [] };
  const h = harness(path.resolve("artifacts/web/src/contexts/CardsContext.tsx"), false, initial, []);
  try {
    await settle();
    const fresh = { ...baseCard, id: "new-import", front: "New question", tags: ["one"] };
    const incoming = [
      fresh,
      { ...fresh, id: "new-duplicate-2", tags: ["two"] },
      { ...fresh, id: "new-duplicate-3", front: " NEW QUESTION ", back: " BACK ", tags: ["three", "two"] },
      { ...stored, id: "existing-duplicate-1", tags: ["first-added"] },
      { ...stored, id: "existing-duplicate-2", tags: ["second-added"] },
      { ...stored, id: "existing-duplicate-3", tags: ["first-added"] },
    ];
    const originalIncoming = clone(incoming);
    assert.deepEqual(h.value.importCards(incoming), { added: 1, merged: 2 });
    await settle();
    const imported = h.value.cards.find(c => c.id === fresh.id);
    const updated = h.value.cards.find(c => c.id === stored.id);
    assert.equal(h.value.cards.length, 2, "Duplicate rows do not create extra cards");
    assert.deepEqual(imported.tags, ["one", "two", "three"], "New card retains tags from every duplicate row");
    assert.deepEqual(updated.tags, ["original", "first-added", "second-added"], "Existing card accumulates all added tags");
    assert.ok(updated.updatedAt > stored.updatedAt, "Tags survive authoritative server timestamp checks");
    for (const field of ["createdAt", "reviewAt", "rememberCount", "totalReviews", "forgetCount", "lastReviewAt", "lastReviewResult"]) {
      assert.equal(updated[field], stored[field], `Existing ${field} is not reset`);
      assert.equal(imported[field], fresh[field], `New ${field} comes from the first row`);
    }
    assert.deepEqual(incoming, originalIncoming, "Input cards are not mutated");
    const firstState = clone(h.value.cards);
    assert.deepEqual(h.value.importCards(incoming), { added: 0, merged: 0 }, "Reimporting identical rows reports no tag changes");
    await settle();
    assert.deepEqual(h.value.cards, firstState, "Idempotent reimport preserves timestamps and tags");
    const repeated = { ...fresh, id: "another-key", front: "Different", tags: ["same"] };
    assert.deepEqual(h.value.importCards([repeated, { ...repeated, id: "same-key" }]), { added: 1, merged: 0 });
    await settle();
    const otherAnswer = { ...fresh, id: "different-answer", back: "Different answer" };
    assert.deepEqual(h.value.importCards([otherAnswer]), { added: 1, merged: 0 }, "Both question and answer determine duplicates");
    await settle();
    await h.debounce();
    const byId = cards => [...cards].sort((a, b) => a.id.localeCompare(b.id));
    assert.deepEqual(byId(h.remote.cards), byId(h.value.cards), "All merged tags persist through real provider sync");
    await h.poll();
    assert.deepEqual(h.value.cards.find(c => c.id === stored.id).tags, updated.tags, "Merged tags survive polling");
    console.log("Web import: cumulative tags on new/existing cards, unique counts, unchanged dates/history, idempotence and sync passed");
  } finally { h.unmount(); h.restore(); }
}

(async () => {
  testSharedRules();
  await testServerMerge();
  const originalNow = Date.now;
  Date.now = () => 1_000;
  try {
    await testImportedTags();
    assert.deepEqual(await run(false), await run(true), "both real providers produce identical synchronization results");
    assert.deepEqual(await recoverySnapshot(false), await recoverySnapshot(true), "offline recovery results match across platforms");
    console.log("Web/Mobile parity: all fields, same-count changes, deletions and concurrent offline recovery passed");
  } finally { Date.now = originalNow; }
})().catch(error => { console.error(error); process.exitCode = 1; });
