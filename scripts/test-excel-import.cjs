const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const { spawnSync } = require("node:child_process");
const ts = require("typescript");
const webRequire = createRequire(path.resolve("artifacts/web/package.json"));
const XLSX = webRequire("xlsx");

if (!process.argv.includes("--timezone-case")) {
  for (const TZ of ["Europe/Kyiv", "Europe/Berlin", "America/New_York", "UTC"]) {
    const result = spawnSync(process.execPath, [__filename, "--timezone-case"], {
      env: { ...process.env, TZ }, stdio: "inherit",
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
} else {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}

async function main() {
  let now = new Date(2026, 9, 30, 12).getTime();
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  class FileReader {
    readAsArrayBuffer(file) { this.onload({ target: { result: file.buffer } }); }
  }
  let exported;
  let exportedFilename;
  const xlsx = { ...XLSX, writeFile(wb, filename) { exported = wb; exportedFilename = filename; } };
  function load(file, imports) {
    const exports = {};
    const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    });
    vm.runInNewContext(outputText, {
      exports, Date: TestDate, FileReader, Uint8Array,
      require(name) {
        assert.ok(Object.hasOwn(imports, name), `Unexpected import ${name}`);
        return imports[name];
      },
    }, { filename: file });
    return exports;
  }
  const dates = load("artifacts/web/src/lib/importDate.ts", { xlsx });
  const importer = load("artifacts/web/src/lib/importExcel.ts", { xlsx, "./importDate": dates });
  const exporter = load("artifacts/web/src/lib/exportExcel.ts", { xlsx });
  const local = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
  for (const [input, expected] of [
    ["30.10.2026, 09:15", local(2026, 10, 30, 9, 15)],
    ["01.11.2026", local(2026, 11, 1)],
    ["2026-11-01", local(2026, 11, 1)],
    ["2026-11-01T09:15", local(2026, 11, 1, 9, 15)],
    ["2026-11-01T09:15:00Z", Date.parse("2026-11-01T09:15:00Z")],
    ["2026-11-01T09:15:00+02:00", Date.parse("2026-11-01T09:15:00+02:00")],
    ["29.02.2028", local(2028, 2, 29)],
    ["25.10.2026, 00:00", local(2026, 10, 25)],
    ["29.03.2026, 00:00", local(2026, 3, 29)],
    ["30.10.2026,\u00a009:15", local(2026, 10, 30, 9, 15)],
    [1, local(1900, 1, 1)],
    [undefined, undefined], ["—", undefined], ["", undefined],
  ]) assert.equal(dates.parseImportDate(input), expected, String(input));
  assert.equal(dates.parseImportDate(1, true), local(1904, 1, 2));
  for (const invalid of ["31.02.2026", "2026-02-30", "2026-02-30T00:00:00Z", "30.10.2026, 25:00", "garbage", -1, Infinity, 60]) {
    assert.throws(() => dates.parseImportDate(invalid), undefined, String(invalid));
  }
  const cards = [-4, 0, 7].map((offset, i) => ({
    id: `fixture-${i}`, front: `Question ${i}`, back: `Answer ${i}`, tags: ["test"],
    createdAt: local(2025, 5, 1, 8, 30), reviewAt: local(2026, 10, 30 + offset, 9),
    rememberCount: 2, totalReviews: 9, forgetCount: 1,
    lastReviewAt: local(2026, 9, 12, 14, 15), lastReviewResult: "remember",
  }));
  const importWorkbook = async wb => importer.importCardsFromExcel({
    buffer: XLSX.write(wb, { type: "array", bookType: "xlsx" }),
  });
  exporter.exportCardsToExcel(cards);
  const roundtrip = await importWorkbook(exported);
  assert.equal(roundtrip.cards.length, 3);
  for (let i = 0; i < cards.length; i++) {
    for (const field of ["front", "back", "createdAt", "reviewAt", "rememberCount", "totalReviews", "forgetCount", "lastReviewAt", "lastReviewResult"]) {
      assert.equal(roundtrip.cards[i][field], cards[i][field], `roundtrip ${field}`);
    }
  }
  const today = local(2026, 10, 30);
  const tomorrow = local(2026, 10, 31);
  assert.equal(roundtrip.cards.filter(c => c.reviewAt < today).length, 1);
  assert.equal(roundtrip.cards.filter(c => c.reviewAt >= today && c.reviewAt < tomorrow).length, 1);
  assert.equal(roundtrip.cards.filter(c => c.reviewAt >= tomorrow).length, 1);
  function workbook(rows) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Карточки");
    return wb;
  }
  const basic = { "Вопрос (лицевая сторона)": "Question", "Ответ (обратная сторона)": "Answer" };
  const numeric = await importWorkbook(workbook([{ ...basic, "Следующее повторение": 46327.5 }]));
  assert.equal(numeric.cards[0].reviewAt, local(2026, 11, 1, 12));
  const noDates = await importWorkbook(workbook([basic]));
  assert.equal(noDates.cards[0].reviewAt, now);
  assert.equal(noDates.cards[0].createdAt, now);
  assert.equal(noDates.cards[0].lastReviewAt, undefined);
  // Invalid populated dates must reject the whole file, not partially import.
  await assert.rejects(importWorkbook(workbook([basic, { ...basic, "Следующее повторение": "31.02.2026" }])), /Строка 3.*Следующее повторение/);
  exporter.downloadTemplate();
  const templateRows = [{
    ...basic,
    "Следующее повторение (опционально)": "01.11.2026",
    "Дата создания (опционально)": "01.05.2025",
  }];
  const template = await importWorkbook(workbook(templateRows));
  assert.equal(template.cards[0].reviewAt, local(2026, 11, 1));
  assert.equal(template.cards[0].createdAt, local(2025, 5, 1));
  for (const [year, month, day, hour, minute, expected] of [
    [2026, 11, 3, 0, 5, "2026-12-03"],
    [2026, 11, 3, 23, 55, "2026-12-03"],
    [2027, 0, 1, 0, 5, "2027-01-01"],
    [2026, 11, 31, 23, 55, "2026-12-31"],
    [2028, 1, 29, 0, 5, "2028-02-29"],
  ]) {
    now = new Date(year, month, day, hour, minute).getTime();
    exporter.exportCardsToExcel([]);
    assert.equal(exportedFilename, `карточки_${expected}.xlsx`, "Filename uses the user's local date at download time");
  }
  console.log(`PASS ${process.env.TZ}: XLSX dates/history/decks preserved; filenames use local dates near midnight, year boundaries and leap days; invalid dates rejected.`);
}
