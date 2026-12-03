const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

if (!process.argv.includes("--timezone-case")) {
  for (const TZ of ["Europe/Kyiv", "Europe/Berlin", "America/New_York", "UTC"]) {
    const result = spawnSync(process.execPath, [__filename, "--timezone-case"], {
      env: { ...process.env, TZ }, stdio: "inherit",
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
  process.exit(0);
}

let now;
class TestDate extends Date {
  static now() { return now; }
}
function load(relativePath, imports = {}) {
  const file = path.resolve(__dirname, "..", relativePath);
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports, Date: TestDate,
    require(name) {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`);
      return imports[name];
    },
  }, { filename: file });
  return exports;
}
const mobileDates = load("artifacts/mobile/utils/dateUtils.ts");
const sources = [
  ["web", load("artifacts/web/src/lib/srs.ts")],
  ["mobile", load("artifacts/mobile/utils/srsUtils.ts", { "@/utils/dateUtils": mobileDates })],
];
const webSrs = sources[0][1];
const sessionFile = path.resolve(__dirname, "../artifacts/web/src/pages/session.tsx");
const sessionText = fs.readFileSync(sessionFile, "utf8");
const sessionAst = ts.createSourceFile(sessionFile, sessionText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function manualHandler(name, daysInput, expected) {
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(sessionAst) === name) {
      initializer = node.initializer.getText(sessionAst);
    }
    ts.forEachChild(node, visit);
  }
  visit(sessionAst);
  assert.ok(initializer, `Missing actual UI handler: ${name}`);
  let updates = 0;
  const exports = {};
  const { outputText } = ts.transpileModule(`exports.run = ${initializer};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(outputText, {
    exports, Date: TestDate, addDays: webSrs.addDays, daysInput,
    card: { id: "synthetic" },
    setReviewAt(value) { assert.equal(value, expected, `${name}: local UI date`); },
    onUpdate(id, patch) {
      assert.equal(id, "synthetic");
      assert.equal(patch.reviewAt, expected, `${name}: persisted date`);
      updates++;
    },
    setDaysInput(value) { assert.equal(value, "", "Clear custom days after applying"); },
  });
  return { run: exports.run, getUpdates: () => updates };
}
const schedule = [1, 4, 25, 120, 365];
const dates = [
  [2026, 9, 25], // Kyiv/Berlin fall-back: the calendar day has 25 hours.
  [2026, 2, 29], // Kyiv/Berlin spring-forward.
  [2026, 10, 1], // New York fall-back.
  [2026, 2, 8], // New York spring-forward.
  [2026, 11, 31], // Year boundary.
  [2028, 1, 28], // Leap year.
];
let assertions = 0;
for (const [year, month, day] of dates) {
  for (const hour of [0, 12, 23]) {
    now = new Date(year, month, day, hour, 30).getTime();
    const today = new Date(year, month, day).getTime();
    const tomorrow = new Date(year, month, day + 1).getTime();
    for (const days of [-4, -1, 0, 1, 2, 4, 7, 25, 90, 120, 365]) {
      const expected = new Date(year, month, day + days, hour, 30).getTime();
      assert.equal(webSrs.addDays(now, days), expected, "Web calendar-day helper preserves wall-clock time");
      assert.equal(mobileDates.addDays(now, days), expected, "Mobile calendar-day helper matches web");
      assertions += 2;
      if (days > 0) {
        const due = new Date(year, month, day + days).getTime();
        const preset = manualHandler("applyPreset", "", due);
        preset.run({ days });
        assert.equal(preset.getUpdates(), 1);
        const custom = manualHandler("applyDays", String(days), due);
        custom.run();
        assert.equal(custom.getUpdates(), 1);
        assertions += 2;
      }
    }
    for (const invalid of ["", "0", "-1", "abc"]) {
      const custom = manualHandler("applyDays", invalid, undefined);
      custom.run();
      assert.equal(custom.getUpdates(), 0, "Invalid custom days must not update the card");
      assertions++;
    }
    for (const overdueDays of [1, 2, 40]) {
      for (let count = 0; count <= 7; count++) {
        const card = {
          id: "synthetic", front: "front", back: "back", tags: [],
          createdAt: new Date(year, month, day - 100).getTime(),
          reviewAt: new Date(year, month, day - overdueDays).getTime(),
          rememberCount: count, totalReviews: 8, forgetCount: 2,
        };
        for (const [platform, srs] of sources) {
          const label = `${process.env.TZ}/${platform}/${year}-${month + 1}-${day}/${hour}h/count=${count}`;
          const expected = new Date(year, month, day + schedule[Math.min(count, 4)]).getTime();
          const remembered = srs.applyRemember(card);
          assert.equal(remembered.reviewAt, expected, `${label}: calendar-day interval from the answer date`);
          assert.ok(remembered.reviewAt >= tomorrow, `${label}: remembered overdue card must leave today's deck`);
          assert.equal(remembered.rememberCount, Math.min(count + 1, 5), label);
          assert.equal(remembered.totalReviews, 9, label);
          assert.equal(remembered.lastReviewAt, now, label);
          assert.equal(remembered.lastReviewResult, "remember", label);
          assert.equal(remembered.updatedAt, now, label);
          const forgotten = srs.applyForget(card);
          assert.ok(forgotten.reviewAt >= today && forgotten.reviewAt < tomorrow, `${label}: forgotten overdue card enters today's deck`);
          assert.equal(forgotten.reviewAt, now, label);
          assert.equal(forgotten.rememberCount, 0, label);
          assert.equal(forgotten.forgetCount, 3, label);
          assert.equal(forgotten.totalReviews, 9, label);
          assert.equal(forgotten.lastReviewResult, "forget", label);
          assert.equal(card.reviewAt, new Date(year, month, day - overdueDays).getTime(), `${label}: source card is not mutated`);
          assertions += 14;
        }
      }
    }
  }
}
console.log(`PASS ${process.env.TZ}: ${assertions} checks; web/mobile scheduling, actual manual UI handlers, calendar helpers, DST and date boundaries.`);
