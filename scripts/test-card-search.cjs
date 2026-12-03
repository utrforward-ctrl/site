const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

function evaluate(source, scope) {
  const exports = {};
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(outputText, { exports, ...scope });
  return exports;
}
const { matchesCardSearch } = evaluate(fs.readFileSync("artifacts/web/src/lib/cardSearch.ts", "utf8"), {});
const cards = [
  { id: "tag-only", front: "One", back: "Один", tags: ["друзья", "разговорное"], createdAt: 1 },
  { id: "front", front: "Мои друзья", back: "My friends", tags: [], createdAt: 2 },
  { id: "back", front: "Friends", back: "Мои друзьями", tags: [], createdAt: 3 },
  { id: "both", front: "Друзья", back: "Friends", tags: ["друзья"], createdAt: 4 },
  { id: "other", front: "Weather", back: "Погода", tags: ["природа"], createdAt: 5 },
];
assert.equal(matchesCardSearch(cards[0], "ДРУЗЬЯ"), false);
assert.equal(matchesCardSearch(cards[0], "  друзья  "), false);
assert.equal(matchesCardSearch(cards[0], "разговор"), false);
assert.equal(matchesCardSearch(cards[1], "  ДРУЗЬЯ  "), true);
assert.equal(matchesCardSearch(cards[4], "друзья"), false);
assert.equal(matchesCardSearch({ front: "", back: "", tags: undefined }, "друзья"), false);
for (const query of ["друзья", "  ДРУЗЬЯ ", "разговор", "погода", "unknown", "", "   "]) {
  let count;
  let ids;
  const scope = {
    cards, query, matchesCardSearch,
    params: { deck: "search", q: query, id: "", run: "" },
    paramKey: "search", sessionIds: [], sessionKeyRef: { current: "" },
    setSessionIds(value) { ids = Array.from(value); },
    setIndex() {}, setDone() {}, setFlipped() {}, setManualMode() {}, setSessionStats() {},
  };
  const layoutPath = "artifacts/web/src/components/layout.tsx";
  const layout = ts.createSourceFile(layoutPath, fs.readFileSync(layoutPath, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const sessionPath = "artifacts/web/src/pages/session.tsx";
  const session = ts.createSourceFile(sessionPath, fs.readFileSync(sessionPath, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node, ast) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === "searchCount") {
      count = evaluate(`exports.run = ${node.initializer.arguments[0].getText(ast)};`, scope).run();
    }
    if (ts.isCallExpression(node) && node.expression.getText(ast) === "useEffect" &&
        node.arguments[0]?.getText(ast).includes('params.deck === "search"')) {
      evaluate(`exports.run = ${node.arguments[0].getText(ast)};`, scope).run();
    }
    ts.forEachChild(node, child => visit(child, ast));
  }
  visit(layout, layout);
  visit(session, session);
  assert.equal(typeof count, "number", "Executed real sidebar counter");
  assert.ok(ids, "Executed real search-deck initialization");
  assert.equal(count, ids.length, `Counter and opened deck agree for ${JSON.stringify(query)}`);
  const expected = cards.filter(c => matchesCardSearch(c, query)).sort((a, b) => b.createdAt - a.createdAt).map(c => c.id);
  assert.deepEqual(ids, expected);
  if (query === "друзья") assert.deepEqual(ids, ["both", "back", "front"]);
  if (query === "разговор") assert.deepEqual(ids, []);
}
console.log("PASS: real sidebar and deck search exclude tag-only matches, preserve text/partial/case-insensitive matching, avoid duplicates and agree for empty queries.");
