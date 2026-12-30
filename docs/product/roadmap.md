# Scan & Split Product Roadmap

> Updated 2026-12-30 after completing R-020 and recording the mobile workspace layout recommendation. Completed deliveries are recorded in the [development changelog](../changelog.md); this backlog contains only unfinished work. R-015 Malaysian food imagery remains queued. Priorities remain unset until product review.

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

### R-021 — Reduce nested card framing on mobile
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Make the mobile bill workspace feel less cramped by removing duplicate section/card framing while preserving clear grouping and the existing assignment workflow.
- **Acceptance:**
  - Flatten top-level section shells on mobile; retain row-level surfaces where they help identify interactive items or controls.
  - Keep the current desktop layout and all mobile content, actions, and assignment behavior intact.
  - At 360px, 390px, and 430px viewport widths, verify there is no horizontal overflow, controls remain comfortable to tap, and the sticky settlement bar does not obscure the final content.
  - Check the workspace with several diners and items, expanded charges, and detailed receipts open.
- **Plan:** [Mobile workspace layout research](../../reports/r-021-mobile-workspace-layout-research-2026-12-30.md)
- **Notes:** Research recommends a flat mobile canvas with section headings/dividers, preserving item-level cards and the existing order/sticky settlement bar. No UI implementation has started.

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
- **Objective:** Choose a production OCR setup that protects receipt images and controls service cost before the Google Play launch.
- **Acceptance:**
  - Compare on-device OCR, self-hosted OCR, and a production backend proxy for receipt accuracy, latency, privacy, and operating cost.
  - Keep all OCR credentials out of the Android package and client code. If production uses Google Vision, use a dedicated production credential held only on the server, with restricted access and usage limits. Keep the personal key out of the production setup.
  - Before launch, document image privacy/disclosure, the abuse model, and a cost ceiling.
  - If using self-hosted PaddleOCR, keep Google Vision available only through the backend as an optional quality fallback, if that remains the chosen design.
- **Plan:** None.
- **Notes:** The previous backlog recommended self-hosted PaddleOCR as the default for public traffic, with Google Vision available through the backend for difficult cases; this remains a proposal, not an approved architecture.
- **Decision needed:** Select the production OCR approach before public launch.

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
