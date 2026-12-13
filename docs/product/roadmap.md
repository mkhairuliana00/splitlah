# Scan & Split Product Roadmap

> Updated 2026-12-13 against the UI revamp on this branch. This backlog contains unfinished work; completed deliveries are recorded in the [development changelog](../changelog.md). Priorities remain unset until product review.

## Context

- The app uses Google Vision OCR with Tesseract fallback.
- The app is currently personal, with a possible future public launch.
- The Google Vision billing issue that returned 403 `BILLING_DISABLED` was fixed on 2026-09-30; see the development changelog.

## Active items

### R-001 — Harden OCR fallback logic
- **Status:** in_progress
- **Priority:** unset (not recorded in the previous backlog)
- **Objective:** Distinguish transient OCR failures from deterministic configuration errors so the app does not silently return low-quality Tesseract output for fixable cloud configuration failures.
- **Acceptance:**
  - Retryable errors (429 rate limits, 5xx responses, and network timeouts) use exponential backoff and may fall back after retries.
  - Non-retryable errors (401, 403 `BILLING_DISABLED`, and `PERMISSION_DENIED`) are not retried and do not silently fall back; they are logged prominently and surfaced to an alert path.
  - Each OCR result records its engine (`google_vision` or `tesseract`) on the result itself.
  - Tesseract fallback usage has an explicit threshold; exceeding it is treated as an incident rather than normal operation.
- **Plan:** [OCR hardening plan](../plans/r-001-ocr-hardening-2026-12-13.md).
- **Notes:** Session-based monitoring accepted; plan records the three-scan incident threshold and in-app/structured-log alert path. Two coding assignments and a controller checklist are prepared for user dispatch. Implementation and integrated verification remain.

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

### R-005 — Review diner estimate before applying it
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Extend the delivered R-013 diner estimate with review before the people list is populated; evaluate order/grouping cues only if they improve the existing heuristic.
- **Acceptance:**
  - Present the existing suggested participant count for review and correction before applying it to the people list.
  - The estimate does not silently assign items or prevent manual editing.
- **Plan:** None.
- **Notes:** R-013 already estimates diner count from drinks/item quantities and immediately pre-fills people after a successful scan. R-014 adds “We guessed N people. Adjust?” with manual add/remove/rename controls. Those features are delivered; this card retains only the earlier review-before-apply requirement and possible grouping improvements.
- **Decision needed:** Confirm whether review before applying the estimate is still wanted, and which additional grouping cues would justify extending the current heuristic.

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
