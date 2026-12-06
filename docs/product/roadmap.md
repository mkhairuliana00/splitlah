# Scan & Split Product Roadmap

> Consolidated on 2026-11-30. Priorities for migrated items remain unset because the previous backlog did not assign them; set them during product review rather than guessing.

## Context

- The app uses Google Vision OCR with Tesseract fallback.
- The app is currently personal, with a possible future public launch.
- The Google Vision billing issue that returned 403 `BILLING_DISABLED` was fixed on 2026-09-30; see the development changelog.

## Active items

### R-010 — Publish Scan & Split repository on GitHub
- **Status:** done
- **Priority:** unset
- **Objective:** Prepare and publish Scan & Split as a clean, professional, PM-built public GitHub repository.
- **Acceptance:**
  - **Clean Git history:** Squash/reset history so the public repo starts with a clean, professional commit history.
  - **Code, project & docs structure audit:** Done — internal process docs (`AGENTS.md`, `docs/qa-pipeline.md`, `docs/product-management-workflowv1.md`, `docs/conventions.md`, spike notes) are `.gitignore`d and untracked.
  - **Testing decision:** Done — added `node:test` unit tests in `src/lib/receipt-parser.test.ts` and `npm test`.
  - **PM-grade presentation:** Done — rewrote `README.md` with problem statement, key product decisions, fixed doc links, `npm test`, and MIT license; added "Try Sample Receipt" empty-state CTA, "Start New Bill" reset action, and OpenGraph metadata in `src/app/layout.tsx` (visual/UX polish tracked in `R-011`).
  - Switch the GitHub repository visibility to public and confirm a fresh clone builds and runs local OCR without a `GOOGLE_VISION_API_KEY`.

### R-011 — Spike: design improvements for the app
- **Status:** done ([spike report](r-011-design-spike.md))
- **Priority:** unset
- **Objective:** Explore visual, layout, and UX improvements for Scan & Split across desktop and mobile flows.
- **Acceptance:**
  - Audit the current UI (scanning, item assignment, extra charges, and summary/settlement) for usability and visual polish opportunities.
  - Deliver a short spike report with prioritized design recommendations and any trade-offs.

### R-012 — Spike: evaluate making Scan & Split a mobile app
- **Status:** done ([spike report](r-012-mobile-app-spike.md))
- **Priority:** unset
- **Objective:** Evaluate options for packaging or building Scan & Split as a mobile app (e.g., PWA, Capacitor, or React Native).
- **Acceptance:**
  - Compare candidate approaches on camera/OCR integration, offline/local Tesseract support, distribution effort, and code reuse with the current Next.js app.
  - Deliver a short spike report with a recommended path and next steps.

### R-013 — Estimate diner count from receipt
- **Status:** done
- **Priority:** unset
- **Objective:** Guess how many people are at the dinner based on the scanned receipt and pre-fill the people count.
- **Acceptance:**
  - Pure estimation helper infers a sensible diner count from parsed receipt items (e.g. drinks, mains, item quantities) with a minimum of 2 when items are present.
  - Pre-fills the people list to the suggested count after scanning a receipt, while still allowing the user to add or remove people freely.

### R-014 — UI/UX design revamp (desktop & mobile web)
- **Status:** in_progress
- **Priority:** unset
- **Objective:** Implement Direction B (sticky workspace + guided empty/scan) from [claudeSpike.md](claudeSpike.md) across desktop and mobile browsers without packaging as a native mobile app.
- **Acceptance:**
  - Guided empty state shows Scan / Sample / Manual entry; scan auto-runs OCR with engine controls collapsed under settings.
  - Workspace uses chip toggle assignment, unassigned banner + split-unassigned, sticky totals (mobile) / right column (desktop).
  - Reconciliation line when computed total ≠ receipt total; share as bottom sheet (mobile) / right column (desktop) with message preview; `RM` display via formatter.
- **Plan:** [r-014-ui-revamp-2026-03-07.md](../plans/r-014-ui-revamp-2026-03-07.md)
- **Links:** [R-011 design spike](r-011-design-spike.md), [Claude UI/UX spike](claudeSpike.md)
- **Notes:** Slices 1–8 implemented on branch; plan checklist complete. Manual phone thumb-reach pass still recommended before retiring the card. Gate 2 lint+build passed 2026-03-07.

### R-009 — Spike: publish Scan & Split safely on GitHub
- **Status:** done ([spike report](r-009-github-publish-spike.md))
- **Objective:** Identify what must change before making the repository public and recommend an OCR setup that someone cloning it can use without the maintainer's Google Vision key.
- **Acceptance:**
  - Review tracked files and Git history for credentials, receipt images, identifying OCR text, and assets with unclear redistribution rights. Record blockers and cleanup steps without copying sensitive values into the report.
  - Try local Tesseract, Google Vision with the user's own key, and at least one open-source alternative on the same anonymized receipt images. Compare correctly paired items and prices, setup effort, cost, and where receipt data goes.
  - Deliver a publication checklist and recommend whether to keep the current OCR setup or change the default. Record any implications for the separate hosted-app decision in [R-003](#r-003--decide-public-launch-ocr-architecture).

### R-008 — Correct duplicate SST on Botanica scans
- **Status:** done
- **Objective:** Count the sale's SST once when the footer repeats the tax breakdown.
- **Acceptance:** The Botanica receipt shows one RM6.23 SST charge and its computed total reconciles with the printed RM110.00 after rounding.
- **Notes:** Replaying the OCR showed a registration number in the charges list, two 6% charges and a computed total of RM116.24.

### R-001 — Harden OCR fallback logic
- **Status:** todo
- **Priority:** unset (not recorded in the previous backlog)
- **Objective:** Distinguish transient OCR failures from deterministic configuration errors so the app does not silently return low-quality Tesseract output for fixable cloud configuration failures.
- **Acceptance:**
  - Retryable errors (429 rate limits, 5xx responses, and network timeouts) use exponential backoff and may fall back after retries.
  - Non-retryable errors (401, 403 `BILLING_DISABLED`, and `PERMISSION_DENIED`) are not retried and do not silently fall back; they are logged prominently and surfaced to an alert path.
  - Each OCR result records its engine (`google_vision` or `tesseract`) on the result itself.
  - Tesseract fallback usage has an explicit threshold; exceeding it is treated as an incident rather than normal operation.
- **Plan:** None.
- **Notes:** The previous backlog did not specify the fallback threshold or alert mechanism; decide those before implementation.
- **Decision needed:** Choose the fallback-rate threshold and alert destination.

### R-002 — Add OCR observability
- **Status:** done
- **Priority:** unset (not recorded in the previous backlog)
- **Objective:** Make OCR pipeline health visible, with fallback rate as the primary signal.
- **Acceptance:**
  - Per request, track which engine served the result, error code/class on failure, and latency per engine.
  - Choose and implement one lightweight review surface: structured logging with periodic review, or a minimal dashboard/daily digest with fallback counts and top error codes.
  - Confidence/quality comparison across engines may be sampled if useful; it is optional.
- **Plan:** None.
- **Notes:** Keep the solution simple; do not build both review surfaces.
- **Decision needed:** Choose structured logging with periodic review or a minimal dashboard/daily digest.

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

### R-005 — Estimate group size from receipt orders
- **Status:** todo
- **Priority:** unset (awaiting product triage)
- **Objective:** Have the app estimate how many people were in the group using order/grouping cues on the receipt.
- **Acceptance:**
  - The app proposes a participant count based on detected order or grouping cues.
  - The proposed count is shown for user review and can be corrected before participants are added.
  - The estimate does not silently assign items or prevent manual editing.
- **Plan:** None.
- **Notes:** No grouping signals or estimation method have been selected yet.
- **Decision needed:** Define which receipt cues count as separate diners/orders and how shared items or unclear groupings are handled.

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
