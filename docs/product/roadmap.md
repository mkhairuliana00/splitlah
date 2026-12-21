# Scan & Split Product Roadmap

> Updated 2026-12-21: R-005 is complete with the user-selected custom-count limit; R-016 emoji sharing is under controller review and browser verification. R-015 Malaysian food imagery remains queued. This backlog contains unfinished work; completed deliveries are recorded in the [development changelog](../changelog.md). Priorities remain unset until product review.

## Context

- The app uses Google Vision OCR with Tesseract fallback.
- The app is currently personal, with a possible future public launch.
- The Google Vision billing issue that returned 403 `BILLING_DISABLED` was fixed on 2026-09-30; see the development changelog.

## Active items

### R-016 — Match shared person emojis to the app
- **Status:** in_progress
- **Priority:** unset (user-reported bug)
- **Objective:** Keep each person's assigned emoji consistent between the app and shared bill text.
- **Acceptance:**
  - Itemized and consolidated messages use each person's current assigned emoji, rather than a fixed icon or omitting it.
  - Original receipt assignment text retains the app's person emojis for individual and shared assignments.
  - Preview, clipboard text, and decoded WhatsApp message match for the same selected view; sharing never generates a new emoji.
  - Names, amounts, item assignment, and receipt view selection remain correct.
- **Plan:** [Fix and verification plan](../plans/r-016-share-person-emojis-2026-12-20.md).
- **Notes:** The saved fix reuses assigned person emojis in itemized/consolidated text and the app's assignment status in original text. Controller review confirmed the shared formatter serves preview, clipboard, and WhatsApp. The coding AI is completing browser comparisons; controller requested removal of an unnecessary status fallback and invalid test fixture before acceptance. R-005's count correction is already verified separately.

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
