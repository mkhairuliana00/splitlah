# Scan & Split Product Roadmap

> Updated 2026-12-30 after completing R-020 and recording R-003 research and the restored R-018 design spike. Completed deliveries are recorded in the [development changelog](../changelog.md); this backlog contains only unfinished work. R-015 Malaysian food imagery remains queued. Priorities remain unset until product review.

## Context

- The app uses Google Vision OCR with Tesseract fallback.
- The app is currently personal, with a possible future public launch.
- The Google Vision billing issue that returned 403 `BILLING_DISABLED` was fixed on 2026-09-30; see the development changelog.

## Milestones

### R-019 ? Publish Scan & Split on Google Play
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Ship a public Android release of Scan & Split through Google Play.
- **Acceptance:**
  - Implement and verify the [public-launch OCR design](#r-003--decide-public-launch-ocr-architecture) before publishing.
  - Test scanning representative receipts, correcting OCR results, splitting bills, and sharing on Android.
  - Complete the store listing and privacy disclosures, submit the release, and verify users can install it from Google Play.

## Active items

### R-018 — Design spike: Simplify the Assign Items layout
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Explore a flatter Assign Items layout that reduces the nested section/item card framing while keeping assignment information and actions clear.
- **Acceptance:**
  - Sketch and compare at least two layout options, including a flat list with row dividers, at mobile and desktop widths.
  - Cover both Items View and People View; check that long item names, prices, assignment status, and edit actions stay easy to find and use.
  - Recommend a layout and document its tradeoffs before scheduling implementation.
- **Plan:** [Assign Items layout design research](../../reports/r-018-assign-layout-design-spike-2026-12-30.md)
- **Notes:** Code review confirms nested framing around Assign Items and nested person/item surfaces in People View. Initial research favors testing a flatter section shell while comparing row treatments; visual comparisons across both views and desktop remain to be completed. No UI implementation has started.

### R-017 — Fix standalone OCR test type checking
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Resolve the existing Node resolver-hook typing mismatch in the OCR route tests so the standalone TypeScript check succeeds.
- **Acceptance:**
  - The standalone TypeScript check reports no missing `registerHooks` export or implicit-any hook parameters in `src/lib/ocr-route.test.ts`.
  - Route tests continue to exercise the existing server contract; runtime OCR behavior remains unchanged.
  - Complete the applicable verification in [QA Pipeline](../qa-pipeline.md#gate-2--done).
- **Plan:** None; choose the smallest compatible test setup after inspecting the installed Node typings.
- **Notes:** Confirmed during R-016 controller review. Production build, lint, and automated tests passed; the separate standalone type check still reports four errors confined to the existing OCR route test. The new share-test errors were removed during review. See [verification evidence](../../reports/r-016-integration-2026-12-21.md#final-command-evidence). No dependency upgrade is authorized by this card.

### R-003 — Decide public-launch OCR architecture
- **Status:** todo
- **Priority:** unset (not recorded in the previous backlog)
- **Objective:** Approve and implement an OCR architecture that protects provider credentials, user receipt images, and service cost before public traffic is enabled.
- **Acceptance:**
  - Approve the provider, production billing owner, and spend ceiling using the [OCR provider research](../plans/r-003-ocr-provider-research-2026-12-30.md).
  - Keep provider credentials server-side and use production-owned, appropriately restricted credentials; do not expose a personal key in the public client.
  - Before launch, enforce and test request validation, abuse/rate controls, usage monitoring, and a way to pause cloud OCR at the agreed ceiling.
  - Document image privacy/disclosure, the abuse model, and whether local OCR can fall back to cloud.
  - Benchmark alternatives on representative Malaysian receipts before replacing Google Vision or adding a structured receipt-extraction provider.
- **Plan:** [Provider research and recommendation](../plans/r-003-ocr-provider-research-2026-12-30.md).
- **Notes:** Research recommends retaining Google Vision behind the existing server route for the first public version, but moving it to an app-owned production project and adding abuse/spend controls. Tesseract.js is already available locally, though current fallback behavior can send scans to the cloud. PaddleOCR and Amazon Textract remain benchmark candidates, not selected providers. No architecture decision or implementation is approved yet.
- **Decision needed:** Confirm the production billing owner, acceptable spend ceiling, and cloud/local fallback policy before public launch.

### R-004 — Self-service tab claims with QR handoff
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Let one person pay the full tab, then let each diner enter a shared self-service portal, claim the items they ate, and proceed automatically to the intended QR code.
- **Acceptance:**
  - A payer can start and share a claim session for a paid tab.
  - Each diner can access the portal and claim items without the payer assigning every item manually.
  - The flow makes claimed, unclaimed, and conflicting item claims clear.
  - After the agreed completion step, each diner is automatically redirected to the agreed QR-code destination.
- **Plan:** None.
- **Notes:** The current app keeps state in browser memory with no persistence. A shared multi-person session will require a persistence/session design and likely architecture changes.
- **Decision needed:** Confirm which QR code/destination to use, how diners enter the portal, and whether redirection happens after each diner claims or after the group completes the split.

### R-006 — Add AI-assisted receipt table interpretation
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Explore using AI to infer receipt-table structure and content, rather than relying only on OCR followed by deterministic parsing.
- **Acceptance:**
  - Evaluate AI-assisted interpretation of receipt rows and columns, item names, quantities, prices, and charges against representative receipts and the current parser.
  - Return validated structured data and surface ambiguous results for user review and editing.
  - Preserve raw OCR and make the decision to complement or replace deterministic parsing based on measured results.
- **Plan:** None.
- **Notes:** This is a product proposal only. The current architecture keeps `receipt-parser.ts` pure and `/api/ocr` as the only server-side external call; an AI integration may require explicit architecture, privacy, and data-flow decisions.
- **Decision needed:** Choose whether AI complements or replaces deterministic parsing, which model/provider to evaluate, and whether receipt images or OCR text may be sent to an external service.

### R-015 — Design spike: Malaysian food imagery on the main page
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Explore a main-page design featuring a picture of Malaysian food while keeping receipt scanning easy to find and use.
- **Acceptance:**
  - Compare at least two image placement/composition directions with mobile and desktop mockups using representative Malaysian food imagery.
  - Keep Scan a receipt, Try a sample receipt, and manual entry clear and usable; show how session OCR warnings fit without overlapping the image or controls.
  - Recommend a direction, food subject, crop, image treatment, and responsive placement, with reasons and tradeoffs.
  - Record the proposed image source, usage rights or generation provenance, accessibility treatment, and image loading/size approach.
  - Deliver a reviewable design recommendation and implementation scope; production UI changes follow a separate implementation decision.
- **Plan:** [Design spike brief](../plans/r-015-malaysian-food-design-spike-2026-12-20.md).
- **Notes:** Requested on 2026-12-20. The spike is queued; no food image or visual direction has been selected.
