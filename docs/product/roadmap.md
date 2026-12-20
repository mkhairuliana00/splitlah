# Scan & Split Product Roadmap

> Updated 2026-12-20 with the agreed R-005 confirmation flow and R-015 Malaysian food imagery design spike. This backlog contains unfinished work; completed deliveries are recorded in the [development changelog](../changelog.md). Priorities remain unset until product review.

## Context

- The app uses Google Vision OCR with Tesseract fallback.
- The app is currently personal, with a possible future public launch.
- The Google Vision billing issue that returned 403 `BILLING_DISABLED` was fixed on 2026-09-30; see the development changelog.

## Active items

### R-003 — Decide public-launch OCR architecture
- **Status:** todo
- **Priority:** unset (not recorded in the previous backlog)
- **Objective:** Choose an OCR architecture that protects the personal Google Vision key, user receipt images, and service cost before public traffic is enabled.
- **Acceptance:**
  - Select either a backend proxy (server-held key, client authentication, per-user rate limits/quotas, and caching) or self-hosted PaddleOCR.
  - No personal Google Vision key is shipped to a public client.
  - Before launch, document image privacy/disclosure, the abuse model, and a cost ceiling.
  - If using self-hosted PaddleOCR, keep Google Vision available only through the backend as an optional quality fallback, if that remains the chosen design.
- **Plan:** None.
- **Notes:** The previous backlog recommended self-hosted PaddleOCR as the default for public traffic, with Google Vision available through the backend for difficult cases; this remains a proposal, not an approved architecture.
- **Decision needed:** Select backend proxy or self-hosted PaddleOCR before public launch.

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

### R-005 — Confirm diner count before creating people
- **Status:** in_progress
- **Priority:** unset (awaiting product triage)
- **Objective:** Let users accept the estimated diner count or enter their own count before creating the people list after a successful scan.
- **Acceptance:**
  - After a scan produces items, show “We estimate N people. Is that correct?” before applying a people count.
  - “Yes, continue” creates exactly the estimated number of people.
  - “Change count” reveals a labelled number input and a “Create people” button; submitting a valid count creates exactly that many people.
  - Invalid input receives an actionable message and does not create people or silently change the submitted count.
  - Assignment and sharing wait until confirmation; afterward users can still add, remove, and rename people. No items are assigned automatically.
  - Manual entry and scans with no parsed items retain their existing recovery paths; a new bill or replacement scan cannot reuse a stale pending confirmation.
- **Plan:** [Implementation plan](../plans/r-005-diner-count-confirmation-2026-12-20.md).
- **Notes:** Flow agreed on 2026-12-20. Controller preparation is underway; one user-enlisted coding AI will implement the flow, followed by controller review and integration. Worker assignment is pending the AI's Orca identity. Keep the existing estimate heuristic; grouping improvements are outside this change.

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
