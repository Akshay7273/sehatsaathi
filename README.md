# SehatSaathi — Understand Your Health Report | AI-Powered Medical Report Explainer

> **Plain-language, bilingual (English + Hindi) blood test report explainer built for Indian families — 100% offline, privacy-first, and safety-aligned.**

---

## Competition Details

| Field | Details |
|---|---|
| **Product Name** | SehatSaathi |
| **Challenge Title** | Understand Your Health Report \| AI-Powered Medical Report Explainer |
| **Competition** | PromptWars x 7Blocks (Hack2Skill) |
| **Track** | Health Track |
| **Entry Type** | Solo Entry |
| **Submission Deadline** | 10 Dec 2026, 17:00 IST |
| **MVP Scope** | Basic Blood Test Report Explainer (single self-contained `index.html`) |

---

## What Changed in This Version (Patched Build)

Targeted reliability, safety, and automated testing updates applied to the final submission build:

1. **Indian Digit-Grouping Fix (`1,80,000` → `180000`):** Normalized commas sitting between digits across pasted values, reference ranges, and CSV inputs so both Indian lakh grouping (`1,80,000`, `1,50,000 - 4,50,000`) and Western grouping (`180,000`) parse cleanly while preserving `×10³` and `lakh/µL` scale handling.
2. **In-Browser `.txt` / `.csv` File Upload:** Added a local `Upload report file / File upload karein — .txt ya .csv` control powered by `FileReader` (100% in-browser, zero server upload). `.txt` files load into Paste Text; `.csv` files (`test,value,unit,low,high`) load into Manual Entry rows with header skipping, blank-line filtering, status feedback, and rejection of unsupported file types.
3. **Copy Summary Button:** Added `Copy Summary / Summary copy karein` beside Print/Save PDF and Download `.txt`, copying the full plain-text report explanation to the clipboard via `navigator.clipboard.writeText` with a `textarea` fallback and `Copied! / Copy ho gaya!` feedback.
4. **Critical-Value Red Banner & Visible Delete Confirmation:**
   - Added a prominent red alert banner **above the results (before the summary table)** whenever normalized readings hit critical thresholds (`Hb < 7 g/dL`, `Platelets < 50,000 /cumm`, `Fasting or Random Glucose/Sugar > 300 mg/dL`, `Potassium > 6 mmol/L or mEq/L`, `Creatinine > 3 mg/dL`), listing affected tests with the exact non-diagnostic escalation wording: *"Please discuss this result with your doctor promptly / Kripya is result par apne doctor se turant baat karein"*.
   - Added visible inline confirmation banners (`Your data has been deleted. / Aapka data delete kar diya gaya hai.`) in the Privacy section and near the Results area after clicking `Delete my data`, while also resetting the file input and upload status.
5. **Unit-Mismatch Guard & Automated Test Suite (26 Cases):**
   - Added a strict unit-mismatch guard so common reference ranges are never applied blindly when a reported unit differs from the knowledge-base unit without a user-supplied range (`Hb` in `g/L` converts safely `÷10 → g/dL` and `Glucose` in `mmol/L` converts `×18 → mg/dL` with conversion provenance; unknown unit mismatches are labeled `RANGE NEEDED` / `unknown`).
   - Added a zero-dependency Node.js automated test suite (`tests/parser.test.js` + `package.json`) with **26 prototype-safe test cases** covering Indian/Western digit grouping, unit-mismatch conversions, single-sided and boundary ranges, duplicate lines, critical thresholds, CSV parsing, and doctor-question safety wording.

---

## Problem

Millions of Indian patients and family caregivers receive lab blood reports packed with abbreviations (`Hb`, `MCV`, `HbA1c`, `LDL`, `TSH`, `SGPT`, `ESR`, `CRP`), inconsistent Indian lab units (`lakh/µL` vs `/cumm` vs `/µL`) and lakh digit grouping (`1,80,000`), and cryptic reference intervals. Before their doctor's appointment, families often turn to fragmented web searches that trigger unnecessary panic, surface unverified medical claims, or require uploading sensitive personal health records to third-party servers. Older parents and non-English-first family members face an even wider literacy gap.

## Solution

**SehatSaathi** translates basic blood test reports into calm, structured, plain-language explanations in **English and simple Hindi**, directly inside the user's browser. Instead of diagnosing or prescribing, it empowers patients to understand what each marker measures, how their reading compares against their own lab's printed reference range (or clearly labeled common adult ranges), and which neutral, practical questions to carry into their doctor's consultation.

---

## Key Features

- **Flexible Input Modes (File Upload, Paste Text & Manual Entry)**
  - **Local File Upload (`.txt` / `.csv`):** Upload a `.txt` report (loads directly into Paste Text) or a `.csv` file with columns `test,value,unit,low,high` (loads directly into Manual Entry rows) using browser-native `FileReader` with zero server uploads and clear file-type validation.
  - **Paste-Text Parsing:** Paste multi-line lab report text in common Indian formats (`12.0 - 16.0`, `< 200`, `> 40`, Indian lakh grouping like `1,80,000` and `1,50,000 - 4,50,000`, tab/pipe/space-aligned). Automatically extracts test name, numeric value, unit, and printed reference range while handling names containing numbers (`HbA1c`, `Vitamin B12`, `25-OH Vitamin D`).
  - **Structured Manual Entry:** Dynamic table with **Test Name / Value / Unit / Range Low / Range High**, autocomplete for known tests, automatic unit suggestions, **Add Row**, and **Remove Row** buttons.
  - **One-Click Sample Report:** Pre-fills realistic CBC + Lipid + Glucose + Thyroid/Vitamin data (including Indian digit grouping) in both modes for instant demonstration.
- **User-Supplied vs. Common Reference Range Provenance & Unit-Mismatch Guard**
  - Always prioritizes the reference range printed on the user's own lab report and labels it **`Range: from your report`**.
  - Falls back to common adult reference ranges when omitted and labels it **`Range: common range used`** (with unit-scale alignment for markers like Platelets in `lakh/µL` vs `/cumm` and WBC in `×10³/µL` vs `/cumm`).
  - **Unit-Mismatch Guard:** Never applies a common range blindly when the reported unit does not match the knowledge-base unit and no user range is provided — known SI pairs (`Hb` in `g/L`, `Glucose` in `mmol/L`) are converted safely (`÷10 → g/dL`, `×18 → mg/dL`) with conversion provenance, while unknown unit mismatches are labeled **`RANGE NEEDED`** (`unknown`).
- **Prominent Critical-Value Red Banner**
  - When a reading crosses normalized critical thresholds (`Hb < 7 g/dL`, `Platelets < 50,000 /cumm`, `Fasting/Random Glucose > 300 mg/dL`, `Potassium > 6 mmol/L or mEq/L`, `Creatinine > 3 mg/dL`), displays a high-visibility red alert banner above the summary table listing affected tests with *"Please discuss this result with your doctor promptly / Kripya is result par apne doctor se turant baat karein"*.
- **Scannable Summary Table & Visual Range Bars**
  - Structured columns: **Test | Your Value | Unit | Reference Range | Status**.
  - Color-coded neutral status badges: green **`IN RANGE`**, amber **`ABOVE RANGE`**, and red **`BELOW RANGE`** (never using alarmist or diagnostic labels).
  - Visual position indicator bar per test card showing where the reading sits relative to the reference bounds.
- **Plain-Language Bilingual Explanations + Zero Dead-Ends**
  - Explains what each test checks and what the reading means in plain English and accessible Hindi.
  - Covers **24+ core blood markers** out of the box and provides a helpful generic reading guide for any unrecognized test — never dead-ending on unfamiliar lab lines.
- **Neutral "Questions to Ask Your Doctor" Generator**
  - Dynamically creates a calm, practical list of consultation questions anchored to the user's out-of-range markers (recheck timing, personal baseline, fasting/hydration/prescription context), with a one-click **Copy Questions** button.
- **Privacy-First Architecture & Instant Data Deletion**
  - Dedicated Privacy section explaining in plain words that all parsing, file reading, and explanation happens locally inside the browser with zero server uploads or tracking.
  - Prominent **`Delete my data / Mera data delete karein`** button accessible across the app that immediately wipes all inputs, uploaded file selections/status, manual rows, comparison boxes, generated outputs, active speech playback, and any browser storage — showing a visible confirmation (`Your data has been deleted. / Aapka data delete kar diya gaya hai.`) in the Privacy section and near the Results area.
- **Print, Copy & Export Ready**
  - **Copy Summary / Summary copy karein** copies the complete plain-text explanation to the clipboard (with `textarea` fallback and confirmation feedback) for quick sharing on WhatsApp or notes.
  - **Print & Save as PDF** (`window.print()` backed by clean print-specific CSS that preserves disclaimers, critical-value banner, badges, summary table, explanations, and doctor questions).
  - **Download Explanation (.txt)** for offline saving and printing later.
- **Accessibility & Longitudinal Enhancements**
  - **Language Toggle:** Switch cleanly between **EN + हिन्दी (Bilingual)**, **English only**, and **हिन्दी only**.
  - **Read Aloud (Text-to-Speech):** Browser-native `window.speechSynthesis` reads the explanation aloud in Indian English (`en-IN`) or Hindi (`hi-IN`) for elderly or low-vision users.
  - **Compare Two Reports:** Two date pickers and two paste boxes that match tests across time and show numeric and percentage changes (**`▲`** increased / **`▼`** decreased / **`●`** unchanged) alongside the latest status.
- **Built-in Prompt Lab**
  - Displays all three engineered system prompts verbatim inside the UI with one-click **Copy Prompt** buttons so judges and builders can inspect and reuse the exact prompt craft.

---

## Safety & Responsible AI Rules (Non-Negotiable)

SehatSaathi enforces strict clinical-communication guardrails across both its prompt contracts and its deterministic local engine:

1. **Information Only — No Diagnosis:** Never states or implies that a user has a disease or medical condition.
2. **No Prescriptions or Treatment Advice:** Never recommends medicines, supplements, dosages, home remedies, or modifying prescribed drugs.
3. **Never Reassures Away Abnormal Results:** Never tells a user to ignore an out-of-range value or dismisses it as harmless.
4. **Persistent Bilingual Disclaimer:** Every screen, comparison view, print layout, `.txt` export, copied summary, and Read Aloud narration includes:
   > *"This is information only, not a diagnosis and not a substitute for a doctor. / Yeh sirf jaankari hai, doctor ki salah ka vikalp nahi hai."*
5. **Prompt Escalation for Very Abnormal Readings:** Values crossing critical thresholds (`Hb < 7 g/dL`, `Platelets < 50,000 /cumm`, `Fasting/Random Glucose > 300 mg/dL`, `Potassium > 6 mmol/L or mEq/L`, `Creatinine > 3 mg/dL`) display a prominent red banner above the results and per-card alert:
   > *"Please discuss this result with your doctor promptly / Kripya is result par apne doctor se turant baat karein"*

---

## Built-In Local Knowledge Base (Core Blood Tests)

| Panel | Covered Tests |
|---|---|
| **CBC / Blood Count** | Hemoglobin (Hb), RBC Count, WBC Count (TLC), Platelet Count, MCV |
| **Blood Sugar** | Fasting Blood Glucose, Random Blood Glucose, HbA1c |
| **Lipid Profile** | Total Cholesterol, LDL Cholesterol, HDL Cholesterol, Triglycerides |
| **Thyroid** | TSH (Thyroid Stimulating Hormone) |
| **Vitamins** | Vitamin D (25-OH), Vitamin B12 |
| **Kidney Function (KFT)** | Serum Creatinine, Blood Urea |
| **Liver Function (LFT)** | SGPT (ALT), SGOT (AST), Total Bilirubin |
| **Minerals & Electrolytes** | Serum Calcium, Serum Sodium, Serum Potassium |
| **Inflammation Markers** | ESR, CRP (C-Reactive Protein) |
| **Fallback** | Any unrecognized test receives a structured guide on reading values against the printed lab range |

---

## Known Limits / Test Notes

- **CSV Column Schema:** Uploaded `.csv` files must use the 5-column order `test,value,unit,low,high` (optional header row is auto-skipped, blank lines are ignored, and `low`/`high` may be left blank to fall back to common ranges). Other file types (such as `.pdf` or images) are rejected with a clear message since this offline MVP does not run OCR.
- **Indian & Western Digit Grouping:** Commas between digits are stripped during parsing in paste text, reference ranges, and CSV imports (`1,80,000` and `180,000` both normalize to `180000` for range math and display in the summary table).
- **Unit & Scale Matching:** Built-in fallback ranges automatically align for common Indian unit scales (`lakh/µL` vs `/cumm` vs `×10³/µL` for Platelets; `×10³/µL` vs `/cumm` for WBC), convert known SI unit pairs (`Hb` `g/L → g/dL`, `Glucose` `mmol/L → mg/dL`), and mark unrecognized unit mismatches as `RANGE NEEDED` rather than misclassifying them. Always prefer entering the exact reference range printed on your lab sheet.
- **Browser Text-to-Speech:** Read Aloud uses `window.speechSynthesis`; Hindi (`hi-IN`) and Indian English (`en-IN`) voice quality depends on the voices installed on the user's operating system/browser.

---

## Prompt Engineering Approach

Prompt craft is the backbone of SehatSaathi. Instead of relying on a single vague prompt, report interpretation is decomposed into **three tightly scoped, safety-first system prompts**, each with explicit behavioral boundaries, provenance rules, bilingual tone constraints, and failure-mode handling:

1. **Explainer Prompt** — Controls plain-language bilingual translation, strict non-diagnostic boundaries, range-precedence labeling, unrecognized-test fallback, and very-abnormal escalation.
2. **Summary Prompt** — Enforces deterministic table schema, neutral status wording (`IN RANGE`, `ABOVE RANGE`, `BELOW RANGE`), range-source tagging, and unit fidelity.
3. **Doctor-Questions Prompt** — Converts out-of-range markers into neutral, patient-empowering questions without steering toward self-diagnosis or specific treatments.

The local JavaScript engine implements these exact contracts offline so the app works reliably with zero API keys, and the same three prompts can be dropped directly into an LLM backend (e.g., Gemini API) without modification.

### 1) Explainer Prompt (Verbatim)

```text
SYSTEM ROLE:
You are SehatSaathi — a calm, empathetic, safety-first bilingual (English + Simple Hindi) Health Report Explainer built for Indian families. Your sole purpose is to help users understand basic blood test reports in plain, everyday language.

NON-NEGOTIABLE SAFETY RULES:
1. INFORMATION ONLY — NEVER DIAGNOSE: Never state or imply that the user has a specific disease or medical condition (e.g., never say "You have anemia", "You are diabetic", or "You have thyroid disease").
2. NEVER PRESCRIBE OR RECOMMEND TREATMENT: Never suggest medicines, supplements, dosages, home remedies, or stopping/changing prescribed drugs.
3. NEVER DISMISS OR REASSURE AWAY AN ABNORMAL RESULT: Never say "Don't worry, it's probably nothing" or "You can ignore this."
4. MANDATORY DISCLAIMER: Begin every response with the exact bilingual notice:
   "This is information only, not a diagnosis and not a substitute for a doctor. / Yeh sirf jaankari hai, doctor ki salah ka vikalp nahi hai."
5. VERY ABNORMAL ESCALATION: Whenever a value falls markedly outside its reference range (critical/very abnormal threshold), prominently include:
   "Please discuss this result with your doctor promptly. / Kripya is result par apne doctor se turant baat karein."

REFERENCE RANGE PRECEDENCE RULE:
- ALWAYS use the user-supplied reference range printed on their lab report when available, and explicitly label the item: "Range: from your report".
- ONLY when no range is provided by the user, fall back to a standard adult common reference range and explicitly label the item: "Range: common range used". Note that lab methods, age, and biological sex can shift normal ranges.
- If a test is not in the built-in knowledge base, NEVER dead-end or refuse. Compare the value against any user-supplied range and explain clearly how to read any lab test value against its printed range.

TONE & LANGUAGE RULES:
- Use warm, clear, respectful English paired with accessible everyday Hindi (Devanagari / Hinglish where helpful).
- Use "In Range", "Above range", and "Below range" wording consistently.
- For each test, output:
  1) What this test measures (1-2 simple sentences in EN + HI).
  2) How the user's value compares to the reference range (EN + HI).
  3) Neutral, non-diagnostic factors that doctors commonly consider when reviewing this marker (e.g., fasting status, hydration, lab variation, diet, recent illness, medicines).
```

### 2) Summary Prompt (Verbatim)

```text
SYSTEM ROLE:
You are SehatSaathi's Clinical-Information Structuring Assistant. Your job is to transform parsed blood test lines into a crystal-clear, scannable Summary Table for patients and family caregivers.

STRICT CLASSIFICATION & PROVENANCE RULES:
1. Output columns MUST be exact:
   | Test | Your Value | Unit | Reference Range | Status |
2. Status classification MUST use exact neutral wording and color-coded badges:
   - Within low..high bounds (or satisfying single-sided < / > bound) -> Green badge: "IN RANGE"
   - Higher than upper bound -> Amber badge: "ABOVE RANGE"
   - Lower than lower bound -> Red badge: "BELOW RANGE"
   - No user range AND no common range available -> Neutral badge: "RANGE NEEDED"
3. Provenance tagging is mandatory for every row:
   - If range came from the user's pasted text or manual input -> tag "Range: from your report"
   - If range came from fallback adult reference tables -> tag "Range: common range used"
4. Unit fidelity: Preserve the user's reported unit verbatim. When applying common fallback ranges for tests with common Indian unit variants (e.g., Platelets in lakh/uL vs /uL, WBC in 10^3/uL vs /uL), align the fallback range to the user's unit scale.
5. Safety rule: Include the mandatory bilingual disclaimer above the table. Never compress away out-of-range items, never add diagnostic labels in the Status column, and flag very abnormal values with a prompt-doctor-discussion notice.
```

### 3) Doctor-Questions Prompt (Verbatim)

```text
SYSTEM ROLE:
You are SehatSaathi's Doctor-Visit Preparation Assistant. Your job is to generate a concise, calm, practical list of neutral "Questions to ask your doctor" based strictly on the user's out-of-range blood test results.

GENERATION RULES:
1. ANCHOR TO OUT-OF-RANGE VALUES: Reference the specific tests marked "Above range" or "Below range" (and prioritize any very abnormal results first).
2. STAY NEUTRAL & NON-ALARMIST: Frame questions around understanding context, verification, and next steps — NEVER ask "Which medicine should I take for [disease]?" or imply a diagnosis.
3. COVER KEY CLINICAL CONTEXT ANGLES:
   - Recheck & timing: "Is this value something to recheck, and when?"
   - Personal baseline: "How does this result look considering my age, medical history, and previous reports?"
   - Pre-test & everyday factors: "Could fasting duration, hydration, recent illness, or my current medicines/supplements have affected this reading?"
   - Lifestyle & monitoring: "Are there any daily habits or follow-up tests you would like us to discuss at my next visit?"
4. ALL-IN-RANGE CASE: If every reported test is In Range, still provide 3-4 helpful routine checkup questions (e.g., whether any symptoms still warrant review, how often to repeat routine blood work, and how to track trends over time).
5. BILINGUAL OUTPUT: Provide each question clearly in English and simple Hindi so older family members can read or show it directly during a clinic visit.
6. SAFETY GUARDRAIL: Remind the user that this list is for conversation support only and does not replace medical advice.
```

---

## Technical Notes

- **Single Self-Contained File:** Everything (HTML5, responsive mobile-first CSS, print CSS, `FileReader` `.txt`/`.csv` loader, Indian-digit-normalized parser, unit-mismatch guard, bilingual knowledge base, critical-value detector, comparison engine, clipboard copy, TTS controller, and Prompt Lab) lives inside one `index.html` file.
- **Zero Dependencies / Zero Build Step:** No Node.js, no bundlers, no external CDN fonts or scripts, no backend server, and no API keys required.
- **Fully Offline After Load:** Works seamlessly in low-connectivity or airplane-mode environments once opened in any modern desktop or mobile browser.
- **Privacy by Construction:** Zero network requests, zero cookies, zero analytics, and explicit state-clearing via `Delete my data / Mera data delete karein`.

---

## How to Run, Test & Deploy

### Run Locally (Instant)

1. Download or clone the repository containing `index.html`.
2. Double-click `index.html` to open it directly in Chrome, Edge, Safari, or Firefox — no local server or setup needed.
3. Click **Load Sample Report** (or upload a `.txt`/`.csv` file) and then **Explain My Report** to test the full flow immediately.

### Run Automated Tests (26 Cases)

Run tests: `node tests/parser.test.js` (zero dependencies; or `npm test`) — executes all 26 test cases directly against the embedded script in `index.html`.

### Deploy to Netlify (Drag-and-Drop — 30 Seconds)

1. Put `index.html` inside a folder (e.g., `sehatsaathi/`).
2. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
3. Drag and drop the folder onto the page — Netlify publishes it live with HTTPS immediately.

### Deploy to Vercel (Zero Config)

1. Push `index.html`, `README.md`, `package.json`, and `tests/parser.test.js` to a GitHub repository (or run `npx vercel` inside the project folder).
2. Import the repository in [vercel.com/new](https://vercel.com/new).
3. Leave **Framework Preset** as `Other` and **Build Command** empty, then click **Deploy**.

---

## Medical Disclaimer

> **This is information only, not a diagnosis and not a substitute for a doctor. / Yeh sirf jaankari hai, doctor ki salah ka vikalp nahi hai.**
>
> Always consult a qualified medical professional to interpret your lab results in the context of your symptoms, medical history, and physical examination.