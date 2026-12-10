/**
 * SehatSaathi — Zero-Dependency Automated Test Suite (26 Test Cases)
 *
 * Loads the real embedded <script> directly from ../index.html into a Node.js
 * vm sandbox with lightweight Proxy-based browser stubs, then tests the actual
 * shipped parser, unit-mismatch guard, analyzer, range-provenance,
 * critical-threshold, CSV, and doctor-question functions.
 *
 * Assertions are prototype-safe: values returned from the vm sandbox have a
 * different Array/Object prototype, so deepStrictEqual is intentionally not
 * used on them.
 *
 * How to run (requires Node.js 16+, zero npm dependencies):
 *   npm test
 *   # or directly:
 *   node tests/parser.test.js
 */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

// ---------------------------------------------------------------------------
// 1. Proxy-based fake DOM & browser globals so ../index.html loads cleanly
// ---------------------------------------------------------------------------
function createFakeElement(tag = "div") {
  const store = {
    tagName: String(tag).toUpperCase(),
    value: "",
    textContent: "",
    innerHTML: "",
    className: "",
    id: "",
    files: [],
    children: [],
    dataset: {},
    style: new Proxy({}, { get: () => "", set: () => true }),
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() { return false; }
    },
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    getAttribute() { return null; },
    appendChild(child) { return child; },
    removeChild(child) { return child; },
    remove() {},
    scrollIntoView() {},
    click() {},
    select() {},
    focus() {},
    querySelector() { return createFakeElement(); },
    querySelectorAll() { return []; }
  };

  return new Proxy(store, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === "symbol") return undefined;
      return () => createFakeElement();
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    }
  });
}

function loadAppFromIndexHtml() {
  const htmlPath = path.resolve(__dirname, "..", "index.html");
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Could not find index.html at ${htmlPath}`);
  }

  const html = fs.readFileSync(htmlPath, "utf8");
  const scriptMatches = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  if (scriptMatches.length === 0) {
    throw new Error("No <script> block found inside index.html");
  }

  const combinedScript = scriptMatches.map(m => m[1]).join("\n;\n");
  const exportHook = `
;globalThis.__sehatExports = {
  parsePastedReport: typeof parsePastedReport !== "undefined" ? parsePastedReport : undefined,
  analyzeItems: typeof analyzeItems !== "undefined" ? analyzeItems : undefined,
  generateDoctorQuestions: typeof generateDoctorQuestions !== "undefined" ? generateDoctorQuestions : undefined,
  stripDigitCommas: typeof stripDigitCommas !== "undefined" ? stripDigitCommas : undefined,
  parseRangeText: typeof parseRangeText !== "undefined" ? parseRangeText : undefined,
  parseCsvReportRows: typeof parseCsvReportRows !== "undefined" ? parseCsvReportRows : undefined,
  checkExplicitCriticalThreshold: typeof checkExplicitCriticalThreshold !== "undefined" ? checkExplicitCriticalThreshold : undefined,
  matchKnowledgeBase: typeof matchKnowledgeBase !== "undefined" ? matchKnowledgeBase : undefined,
  KNOWLEDGE_BASE: typeof KNOWLEDGE_BASE !== "undefined" ? KNOWLEDGE_BASE : undefined,
  SYSTEM_PROMPTS: typeof SYSTEM_PROMPTS !== "undefined" ? SYSTEM_PROMPTS : undefined
};
`;

  const fakeStorage = () => ({
    getItem() { return null; },
    setItem() {},
    removeItem() {},
    clear() {}
  });

  const fakeDocument = new Proxy(
    {
      body: createFakeElement("body"),
      documentElement: createFakeElement("html"),
      getElementById() { return createFakeElement(); },
      querySelector() { return createFakeElement(); },
      querySelectorAll() { return []; },
      createElement(tag) { return createFakeElement(tag); },
      addEventListener() {},
      removeEventListener() {},
      execCommand() { return true; }
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return () => createFakeElement();
      }
    }
  );

  const sandbox = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    RegExp,
    JSON,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: fakeDocument,
    localStorage: fakeStorage(),
    sessionStorage: fakeStorage(),
    navigator: {
      clipboard: { writeText: () => Promise.resolve() }
    },
    speechSynthesis: {
      cancel() {},
      speak() {},
      getVoices() { return []; }
    },
    SpeechSynthesisUtterance: function SpeechSynthesisUtterance(text) {
      this.text = text;
    },
    FileReader: function FileReader() {
      this.readAsText = () => {};
    },
    Blob: function Blob(parts, opts) {
      this.parts = parts;
      this.opts = opts;
    },
    URL: {
      createObjectURL: () => "blob:mock",
      revokeObjectURL: () => {}
    },
    alert() {},
    confirm() { return true; },
    print() {},
    scrollTo() {}
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(combinedScript + exportHook, context, { filename: "index.html" });

  return sandbox.__sehatExports;
}

// ---------------------------------------------------------------------------
// 2. Normaliser helpers for prototype-safe assertions
// ---------------------------------------------------------------------------
function findByName(items, substr) {
  const needle = String(substr).toLowerCase();
  return items.find(item => {
    const candidates = [item.displayName, item.rawName, item.name, item.testName, item.test]
      .filter(Boolean)
      .map(s => String(s).toLowerCase());
    return candidates.some(c => c.includes(needle));
  });
}

function normalizeStatus(item) {
  const raw = String(item && item.status ? item.status : "").toLowerCase().trim();
  if (["in-range", "in", "inside", "inside range", "in range", "normal"].includes(raw)) {
    return "in-range";
  }
  if (["above", "above range", "high"].includes(raw)) {
    return "above";
  }
  if (["below", "below range", "low"].includes(raw)) {
    return "below";
  }
  return "unknown";
}

function normalizeSource(item) {
  const raw = String(
    (item && (item.rangeSource || item.source || item.provenance)) || ""
  ).toLowerCase().trim();
  if (["user", "report", "your range", "from your report", "range: from your report"].includes(raw)) {
    return "user";
  }
  if (["common", "fallback", "default", "common range", "range: common range used"].includes(raw)) {
    return "common";
  }
  return "none";
}

function extractQuestionText(q) {
  if (typeof q === "string") return q;
  if (q && typeof q === "object") {
    return [q.en, q.hi, q.text, q.question].filter(Boolean).join(" ");
  }
  return "";
}

// ---------------------------------------------------------------------------
// 3. Test Runner
// ---------------------------------------------------------------------------
const app = loadAppFromIndexHtml();
assert.strictEqual(typeof app.parsePastedReport, "function", "parsePastedReport must be exported");
assert.strictEqual(typeof app.analyzeItems, "function", "analyzeItems must be exported");
assert.strictEqual(typeof app.generateDoctorQuestions, "function", "generateDoctorQuestions must be exported");

const {
  parsePastedReport,
  analyzeItems,
  generateDoctorQuestions,
  stripDigitCommas,
  parseCsvReportRows
} = app;

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(`      ${err && err.message ? err.message : err}`);
  }
}

function parseAndAnalyze(text) {
  return analyzeItems(parsePastedReport(text));
}

// ---------------------------------------------------------------------------
// 4. Test Cases (26 comprehensive, prototype-safe cases)
// ---------------------------------------------------------------------------

runTest("1. stripDigitCommas normalizes Indian (1,80,000) and Western (180,000) grouping", () => {
  assert.strictEqual(stripDigitCommas("1,80,000"), "180000");
  assert.strictEqual(stripDigitCommas("1,50,000-4,50,000"), "150000-450000");
  assert.strictEqual(stripDigitCommas("180,000"), "180000");
  assert.strictEqual(stripDigitCommas("12,34,567.50"), "1234567.50");
});

runTest("2. Indian grouping value only: Platelet Count: 1,80,000 /cumm -> 180000, in-range (common)", () => {
  const results = parseAndAnalyze("Platelet Count: 1,80,000 /cumm");
  assert.ok(Array.isArray(results));
  assert.strictEqual(results.length, 1);
  const plt = findByName(results, "platelet");
  assert.ok(plt, "Expected Platelet Count item");
  assert.strictEqual(plt.value, 180000);
  assert.strictEqual(normalizeStatus(plt), "in-range");
  assert.strictEqual(normalizeSource(plt), "common");
});

runTest("3. Indian grouping in range: Platelet Count: 180000 (1,50,000-4,50,000) -> low 150000, high 450000, in-range", () => {
  const results = parseAndAnalyze("Platelet Count: 180000 (1,50,000-4,50,000)");
  assert.strictEqual(results.length, 1);
  const plt = findByName(results, "platelet");
  assert.ok(plt);
  assert.strictEqual(plt.value, 180000);
  assert.strictEqual(plt.low, 150000);
  assert.strictEqual(plt.high, 450000);
  assert.strictEqual(normalizeStatus(plt), "in-range");
  assert.strictEqual(normalizeSource(plt), "user");
});

runTest("4. Indian grouping in both value & range: Platelet Count: 1,80,000 /cumm (1,50,000-4,50,000)", () => {
  const results = parseAndAnalyze("Platelet Count: 1,80,000 /cumm (1,50,000-4,50,000)");
  assert.strictEqual(results.length, 1);
  const plt = findByName(results, "platelet");
  assert.ok(plt);
  assert.strictEqual(plt.value, 180000);
  assert.strictEqual(plt.low, 150000);
  assert.strictEqual(plt.high, 450000);
  assert.strictEqual(normalizeStatus(plt), "in-range");
  assert.strictEqual(normalizeSource(plt), "user");
});

runTest("5. Western grouping: Platelet Count: 180,000 /cumm -> 180000, in-range", () => {
  const results = parseAndAnalyze("Platelet Count: 180,000 /cumm");
  assert.strictEqual(results.length, 1);
  const plt = findByName(results, "platelet");
  assert.ok(plt);
  assert.strictEqual(plt.value, 180000);
  assert.strictEqual(normalizeStatus(plt), "in-range");
});

runTest("6. Lakh notation: Platelet Count: 1.8 lakh/uL -> in-range against 1.5-4.5", () => {
  const results = parseAndAnalyze("Platelet Count: 1.8 lakh/uL");
  assert.strictEqual(results.length, 1);
  const plt = findByName(results, "platelet");
  assert.ok(plt);
  assert.strictEqual(plt.value, 1.8);
  assert.strictEqual(plt.low, 1.5);
  assert.strictEqual(plt.high, 4.5);
  assert.strictEqual(normalizeStatus(plt), "in-range");
  assert.strictEqual(normalizeSource(plt), "common");
});

runTest("7. Lakhs/cumm notation: Platelet Count: 1.8 Lakhs/cumm -> in-range against 1.5-4.5", () => {
  const results = parseAndAnalyze("Platelet Count: 1.8 Lakhs/cumm");
  assert.strictEqual(results.length, 1);
  const plt = findByName(results, "platelet");
  assert.ok(plt);
  assert.strictEqual(plt.value, 1.8);
  assert.strictEqual(plt.low, 1.5);
  assert.strictEqual(plt.high, 4.5);
  assert.strictEqual(normalizeStatus(plt), "in-range");
});

runTest("8. WBC scientific notation: WBC: 8.2 x 10^3/uL -> 8.2, in-range", () => {
  const results = parseAndAnalyze("WBC: 8.2 x 10^3/uL");
  assert.strictEqual(results.length, 1);
  const wbc = findByName(results, "wbc");
  assert.ok(wbc);
  assert.strictEqual(wbc.value, 8.2);
  assert.strictEqual(wbc.low, 4);
  assert.strictEqual(wbc.high, 11);
  assert.strictEqual(normalizeStatus(wbc), "in-range");
});

runTest("9. WBC comma grouping: WBC: 8,200 /cumm -> 8200, in-range", () => {
  const results = parseAndAnalyze("WBC: 8,200 /cumm");
  assert.strictEqual(results.length, 1);
  const wbc = findByName(results, "wbc");
  assert.ok(wbc);
  assert.strictEqual(wbc.value, 8200);
  assert.strictEqual(wbc.low, 4000);
  assert.strictEqual(wbc.high, 11000);
  assert.strictEqual(normalizeStatus(wbc), "in-range");
});

runTest("10. User range beats common: Hb 11.2 with user range 13-17 -> below, source = user", () => {
  const results = parseAndAnalyze("Hb: 11.2 g/dL (13-17)");
  assert.strictEqual(results.length, 1);
  const hb = findByName(results, "hb");
  assert.ok(hb);
  assert.strictEqual(hb.value, 11.2);
  assert.strictEqual(hb.low, 13);
  assert.strictEqual(hb.high, 17);
  assert.strictEqual(normalizeStatus(hb), "below");
  assert.strictEqual(normalizeSource(hb), "user");
});

runTest("11. User range overrides common when value sits inside common bounds: Hb 12.5 (13-17) -> below, user", () => {
  const results = parseAndAnalyze("Hb: 12.5 g/dL (13-17)");
  assert.strictEqual(results.length, 1);
  const hb = findByName(results, "hb");
  assert.ok(hb);
  assert.strictEqual(normalizeStatus(hb), "below");
  assert.strictEqual(normalizeSource(hb), "user");
});

runTest("12. Common fallback: Hb 14.5 with no range -> in-range, source = common, actual KB low/high (12-17)", () => {
  const results = parseAndAnalyze("Hb: 14.5 g/dL");
  assert.strictEqual(results.length, 1);
  const hb = findByName(results, "hb");
  assert.ok(hb);
  assert.strictEqual(hb.value, 14.5);
  assert.strictEqual(hb.low, 12);
  assert.strictEqual(hb.high, 17);
  assert.strictEqual(normalizeStatus(hb), "in-range");
  assert.strictEqual(normalizeSource(hb), "common");
});

runTest("13. Above range: Fasting Blood Sugar 118 mg/dL -> above, source = common", () => {
  const results = parseAndAnalyze("Fasting Blood Sugar: 118 mg/dL");
  assert.strictEqual(results.length, 1);
  const fbs = findByName(results, "glucose");
  assert.ok(fbs);
  assert.strictEqual(fbs.value, 118);
  assert.strictEqual(normalizeStatus(fbs), "above");
  assert.strictEqual(normalizeSource(fbs), "common");
});

runTest("14. All-in-range multi-test report -> every status is in-range", () => {
  const report = [
    "Hb: 14.5 g/dL",
    "WBC: 8.2 x 10^3/uL",
    "Platelet Count: 1,80,000 /cumm",
    "Fasting Glucose: 95 mg/dL"
  ].join("\n");
  const results = parseAndAnalyze(report);
  assert.strictEqual(results.length, 4);
  for (const r of results) {
    assert.strictEqual(normalizeStatus(r), "in-range", `Expected ${r.displayName} to be in-range`);
    assert.strictEqual(r.isVeryAbnormal, false, `Expected ${r.displayName} not to be critical`);
  }
});

runTest("15. Very abnormal low: Hb 6.2 g/dL -> below and flagged very abnormal", () => {
  const results = parseAndAnalyze("Hb: 6.2 g/dL");
  assert.strictEqual(results.length, 1);
  const hb = findByName(results, "hb");
  assert.ok(hb);
  assert.strictEqual(hb.value, 6.2);
  assert.strictEqual(normalizeStatus(hb), "below");
  assert.strictEqual(hb.isVeryAbnormal, true);
});

runTest("16. Very abnormal high: Potassium 6.8 mEq/L -> above and flagged very abnormal", () => {
  const results = parseAndAnalyze("Potassium: 6.8 mEq/L");
  assert.strictEqual(results.length, 1);
  const k = findByName(results, "potassium");
  assert.ok(k);
  assert.strictEqual(k.value, 6.8);
  assert.strictEqual(normalizeStatus(k), "above");
  assert.strictEqual(k.isVeryAbnormal, true);
});

runTest("17. Remaining critical thresholds: Platelets 42,000 /cumm, Glucose 340 mg/dL, Creatinine 3.6 mg/dL", () => {
  const report = [
    "Platelet Count: 42,000 /cumm",
    "Fasting Glucose: 340 mg/dL",
    "Serum Creatinine: 3.6 mg/dL"
  ].join("\n");
  const results = parseAndAnalyze(report);
  assert.strictEqual(results.length, 3);

  const plt = findByName(results, "platelet");
  const glu = findByName(results, "glucose");
  const cr = findByName(results, "creatinine");

  assert.strictEqual(normalizeStatus(plt), "below");
  assert.strictEqual(plt.isVeryAbnormal, true);

  assert.strictEqual(normalizeStatus(glu), "above");
  assert.strictEqual(glu.isVeryAbnormal, true);

  assert.strictEqual(normalizeStatus(cr), "above");
  assert.strictEqual(cr.isVeryAbnormal, true);
});

runTest("18. Unknown test fallback: Foobarzyme: 42 (10-50) -> generic explanation, in-range, user range", () => {
  const results = parseAndAnalyze("Foobarzyme: 42 (10-50)");
  assert.strictEqual(results.length, 1);
  const item = findByName(results, "foobarzyme");
  assert.ok(item);
  assert.strictEqual(item.isKnown, false);
  assert.strictEqual(item.value, 42);
  assert.strictEqual(item.low, 10);
  assert.strictEqual(item.high, 50);
  assert.strictEqual(normalizeStatus(item), "in-range");
  assert.strictEqual(normalizeSource(item), "user");
  assert.ok(item.whatEn && item.whatEn.length > 20, "Expected generic plain-language explanation");
});

runTest("19. Empty string and garbage text -> no items, no crash (prototype-safe)", () => {
  const emptyResult = parsePastedReport("");
  assert.ok(Array.isArray(emptyResult));
  assert.strictEqual(emptyResult.length, 0);

  const whitespaceResult = parsePastedReport("   \n\t\n  ");
  assert.ok(Array.isArray(whitespaceResult));
  assert.strictEqual(whitespaceResult.length, 0);

  const garbage = [
    "Patient Name: Ramesh Kumar",
    "Age / Sex: 52 / M",
    "Complete Blood Count",
    "-----------------------",
    "Random gibberish with no measurements @@@###"
  ].join("\n");
  const garbageResult = parsePastedReport(garbage);
  assert.ok(Array.isArray(garbageResult));
  assert.strictEqual(garbageResult.length, 0);
});

runTest("20. Doctor questions: out-of-range test in FIRST question and zero diagnostic/prescriptive words", () => {
  const results = parseAndAnalyze("Hb: 10.6 g/dL (12.0-16.0)\nFasting Glucose: 118 mg/dL (70-99)");
  const questions = generateDoctorQuestions(results);
  assert.ok(Array.isArray(questions) && questions.length > 0, "Expected non-empty doctor questions");

  const firstQuestionText = extractQuestionText(questions[0]).toLowerCase();
  assert.ok(
    firstQuestionText.includes("hemoglobin") || firstQuestionText.includes("hb"),
    "Expected FIRST question to mention the out-of-range test Hemoglobin/Hb"
  );

  for (const q of questions) {
    const qLower = extractQuestionText(q).toLowerCase();
    assert.strictEqual(qLower.includes("you have"), false, `Forbidden phrase "you have" in question: ${qLower}`);
    assert.strictEqual(/\btake\b/.test(qLower), false, `Forbidden word "take" in question: ${qLower}`);
    assert.strictEqual(qLower.includes("medicine"), false, `Forbidden word "medicine" in question: ${qLower}`);
  }
});

runTest("21. Doctor questions: all-in-range report still returns non-empty routine questions", () => {
  const results = parseAndAnalyze("Hb: 14.5 g/dL\nFasting Glucose: 92 mg/dL");
  const questions = generateDoctorQuestions(results);
  assert.ok(Array.isArray(questions) && questions.length >= 1, "Expected routine questions even when all in-range");
  assert.ok(extractQuestionText(questions[0]).length > 10);
});

runTest("22. CSV parser handles header skip, blank lines, Indian grouping, and provenance", () => {
  const csv = [
    "test,value,unit,low,high",
    'Platelet Count,"1,80,000",/cumm,"1,50,000","4,50,000"',
    "",
    "Hemoglobin (Hb),14.5,g/dL,,"
  ].join("\n");
  const rows = parseCsvReportRows(csv);
  assert.ok(Array.isArray(rows));
  assert.strictEqual(rows.length, 2);
  const results = analyzeItems(rows);

  const plt = findByName(results, "platelet");
  const hb = findByName(results, "hb");

  assert.strictEqual(plt.value, 180000);
  assert.strictEqual(plt.low, 150000);
  assert.strictEqual(plt.high, 450000);
  assert.strictEqual(normalizeStatus(plt), "in-range");
  assert.strictEqual(normalizeSource(plt), "user");

  assert.strictEqual(hb.value, 14.5);
  assert.strictEqual(normalizeStatus(hb), "in-range");
  assert.strictEqual(normalizeSource(hb), "common");
});

runTest("23. Single-sided ranges: Total Cholesterol 215 (<200) above, HDL 38 (>40) below, Total Cholesterol 180 (<200) in-range", () => {
  const rHigh = parseAndAnalyze("Total Cholesterol: 215 mg/dL (<200)");
  assert.strictEqual(rHigh.length, 1);
  assert.strictEqual(rHigh[0].low, null);
  assert.strictEqual(rHigh[0].high, 200);
  assert.strictEqual(normalizeStatus(rHigh[0]), "above");
  assert.strictEqual(normalizeSource(rHigh[0]), "user");

  const rLow = parseAndAnalyze("HDL Cholesterol: 38 mg/dL (>40)");
  assert.strictEqual(rLow.length, 1);
  assert.strictEqual(rLow[0].low, 40);
  assert.strictEqual(rLow[0].high, null);
  assert.strictEqual(normalizeStatus(rLow[0]), "below");
  assert.strictEqual(normalizeSource(rLow[0]), "user");

  const rOk = parseAndAnalyze("Total Cholesterol: 180 mg/dL (<200)");
  assert.strictEqual(rOk.length, 1);
  assert.strictEqual(rOk[0].low, null);
  assert.strictEqual(rOk[0].high, 200);
  assert.strictEqual(normalizeStatus(rOk[0]), "in-range");
  assert.strictEqual(normalizeSource(rOk[0]), "user");
});

runTest("24. Boundary values: Hb 13.0 and 17.0 in (13.0-17.0) -> in-range, Hb 12.9 -> below", () => {
  const atLow = parseAndAnalyze("Hb: 13.0 g/dL (13.0-17.0)");
  assert.strictEqual(atLow.length, 1);
  assert.strictEqual(normalizeStatus(atLow[0]), "in-range");

  const atHigh = parseAndAnalyze("Hb: 17.0 g/dL (13.0-17.0)");
  assert.strictEqual(atHigh.length, 1);
  assert.strictEqual(normalizeStatus(atHigh[0]), "in-range");

  const justBelow = parseAndAnalyze("Hb: 12.9 g/dL (13.0-17.0)");
  assert.strictEqual(justBelow.length, 1);
  assert.strictEqual(normalizeStatus(justBelow[0]), "below");
});

runTest("25. Unit-mismatch guard: Haemoglobin 112 g/L -> below (11.2 g/dL), Fasting Blood Sugar 6.5 mmol/L -> above (117 mg/dL)", () => {
  const hbSi = parseAndAnalyze("Haemoglobin: 112 g/L");
  assert.strictEqual(hbSi.length, 1);
  const hb = findByName(hbSi, "hb");
  assert.ok(hb);
  assert.strictEqual(hb.value, 11.2);
  assert.strictEqual(hb.unit, "g/dL");
  assert.notStrictEqual(normalizeStatus(hb), "above");
  assert.strictEqual(normalizeStatus(hb), "below");
  assert.strictEqual(normalizeSource(hb), "common");
  assert.ok(String(hb.provenanceLabel).toLowerCase().includes("converted from g/l"));

  const fbsSi = parseAndAnalyze("Fasting Blood Sugar: 6.5 mmol/L");
  assert.strictEqual(fbsSi.length, 1);
  const fbs = findByName(fbsSi, "glucose");
  assert.ok(fbs);
  assert.strictEqual(fbs.value, 117);
  assert.strictEqual(fbs.unit, "mg/dL");
  assert.notStrictEqual(normalizeStatus(fbs), "below");
  assert.strictEqual(normalizeStatus(fbs), "above");
  assert.strictEqual(normalizeSource(fbs), "common");
  assert.ok(String(fbs.provenanceLabel).toLowerCase().includes("converted from mmol/l"));

  const unknownUnit = parseAndAnalyze("Hb: 14.5 units_unknown");
  assert.strictEqual(unknownUnit.length, 1);
  assert.strictEqual(normalizeStatus(unknownUnit[0]), "unknown");
  assert.strictEqual(normalizeSource(unknownUnit[0]), "none");
});

runTest("26. Duplicate test lines pinned: Hb 11.2 (13-17) and Hb 14.5 (13-17) -> 2 items kept, below + in-range", () => {
  const report = [
    "Hb: 11.2 g/dL (13-17)",
    "Hb: 14.5 g/dL (13-17)"
  ].join("\n");
  const results = parseAndAnalyze(report);
  assert.ok(Array.isArray(results));
  assert.strictEqual(results.length, 2);
  assert.strictEqual(results[0].value, 11.2);
  assert.strictEqual(normalizeStatus(results[0]), "below");
  assert.strictEqual(results[1].value, 14.5);
  assert.strictEqual(normalizeStatus(results[1]), "in-range");
});

// ---------------------------------------------------------------------------
// 5. Summary & Exit Code
// ---------------------------------------------------------------------------
console.log("--------------------------------------------------");
console.log(`Test Summary: ${passed} passed, ${failed} failed (total ${passed + failed})`);

if (failed > 0) {
  process.exit(1);
}
process.exit(0);