# Development Changelog

This log records completed development work. Versioned release history remains in [`VERSION.md`](../VERSION.md); avoid duplicating its release details here.

## 2026-12-30 — Complete Assign Items layout design spike (R-018)
- **What:** Compared three responsive layout directions for Items View and People View and recommended flattening the section shell while retaining item boundaries and desktop table headings.
- **Why:** Reduce stacked card framing without sacrificing assignment grouping, touch targets, or scanability.
- **Links:** [Layout comparison prototype](../reports/r-018-layout-comparison.html), [research and tradeoffs](../reports/r-018-assign-layout-design-spike-2026-12-30.md)

## 2026-12-30 — Apply Direction A to Assign Items (R-018)
- **What:** Removed the Assign Items section shell and People View person cards while preserving mobile item cards and desktop table headings.
- **Why:** Reduce card-on-card framing while keeping item boundaries and clear person grouping.
- **Links:** [Assign Items section](../src/components/sections/assign-items.tsx), [layout comparison](../reports/r-018-layout-comparison.html)

## 2026-12-30 — Polish WhatsApp receipts and assignment labels (R-020)
- **What:** Added a clear itemized receipt layout with bold person totals, formatted consolidated and original receipts consistently, and made assignee names visible beside their emojis.
- **Why:** Make split messages easier to scan and reduce guesswork when assigning items to people.
- **Links:** [R-020 design and assignment UX notes](../reports/r-020-personalized-whatsapp-design-spike-2026-12-30.md)

## 2026-12-29 ? Match scanned rounding and choose a format when sharing
- **What:** Preserve printed charge amounts on scan, recognize rounding adjustments that reconcile the receipt, and choose the receipt format directly in Review & Share.
- **Why:** Match the printed bill and choose a format where the message is shared.

## 2026-12-29 ? Read repeated receipt rows, service fees, totals, and Pax
- **What:** Receipt parsing keeps separately printed identical items, recognizes service fee labels, and reads tax-inclusive totals. Count confirmation uses a valid printed Pax count when available.
- **Why:** Match the receipt before diners start assigning items.

## 2026-12-29 ? Hide claimed items in People View
- **What:** After saving a claim, People View shows the item only for its assignees. Removing the last assignment makes the item available to everyone again.
- **Why:** Keep claimed items out of other diners' pick lists.

## 2026-12-29 ? Improve diner estimates and bill editing
- **What:** Diner estimates account for food and drink quantities. The count editor prefills and selects the estimate, item names wrap in both assignment views, and zero charge rates are selected on focus.
- **Why:** Make group estimates less sensitive to a small drink count and make bill details easier to read and edit.

## 2026-12-21 — Match shared person emojis to the app (R-016)
- **What:** Itemized and consolidated messages now use each person's assigned emoji; original receipt messages reuse the displayed assignment status. Simplified the share regression tests to import their dependencies directly.
- **Why:** Keep person labels consistent across the app, preview, clipboard, and WhatsApp, including after a rename.
- **Links:** [Sharing journey](product/user-journeys.md#7-review-and-share-the-split), [controller review and verification](../reports/r-016-integration-2026-12-21.md).

## 2026-12-20 — Confirm diner count before creating people (R-005)
- **What:** Added estimate confirmation and a custom-count form before assignment; exact validated counts create people once, with inline errors and a bounded allocation safeguard.
- **Why:** Let diners correct the estimate before populating the people list. The user selected a 20-person count-creation limit, replacing the initial controller-selected cap; the estimate heuristic and later person editing remain unchanged.
- **Links:** [Count confirmation journey](product/user-journeys.md#1-first-time-user-try-a-sample-receipt), [state and validation contract](architecture.md#diner-count-confirmation), [review and verification evidence](../reports/r-005-integration-2026-12-20.md).

## 2026-12-14 — Harden OCR retries and fallback (R-001)
- **What:** Integrated structured cloud errors, bounded transient retries, conditional local fallback, actual engine metadata, and session health warnings; corrected timeout/classification gaps during controller review.
- **Why:** Configuration and authentication failures must be visible instead of silently returning local OCR output; repeated cloud degradation now raises a session incident.
- **Links:** [OCR policy](architecture.md#ocr-pipeline), [integration review and verification](../reports/r-001-integration-2026-12-14.md), [recovery journey](product/user-journeys.md#8-recover-from-an-unsuccessful-scan)

## 2026-12-13 — Complete R-014 UI/UX revamp
- **What:** Closed R-014 after the user confirmed the changes were merged, pushed, and validated on a real phone, including the remaining thumb-reach check.
- **Why:** All remaining revamp checks are complete; removed the active backlog item and retired its temporary plan.
- **Verification:** The share-preview fix passed QA gate 2: lint exited 0 with three existing warnings; production build exited 0. Browser checks at widths 1302 and 390 confirmed exact preview equality with the clipboard argument and decoded WhatsApp URL for all three receipt views. The user supplied real-phone validation; no new runtime changes were made during closure.
- **Links:** [Current user journeys](product/user-journeys.md), [feature inventory](product/features.md)

## 2026-12-13 — Match share preview to the selected receipt view
- **What:** Removed the share preview's consolidated-view override so it uses the same input and formatter as Copy and WhatsApp for every receipt view.
- **Why:** Let users review the exact message they are about to share.
- **Links:** [User journey](product/user-journeys.md#7-review-and-share-the-split), [verification](#2026-12-13--complete-r-014-uiux-revamp)

## 2026-03-07 — R-014 slices 4–8: staged workspace, share, charges, polish
- **What:** Added empty/scanning/review/share stages, sticky mobile settlement bar + desktop Who owes what column, share sheet with preview, collapsed charges with duplicate-label hints, teal accent tokens, `prefers-reduced-motion`, and auto-run OCR with settings collapsed.
- **Why:** Deliver Direction B from the Claude UI spike: guided start, live assignment feedback, and trustworthy share.
- **Links:** [Current user journeys](product/user-journeys.md)

## 2026-03-07 — R-014 slices 2–3: chip assignment + unassigned state
- **What:** Replaced per-item `<select>` with shared `ItemRow` chip toggles (multi-person equal split), edit-on-demand rows, unassigned amber banner/counter, and Split unassigned equally.
- **Why:** Cut the highest-friction assignment loop and make unassigned items obvious.
- **Links:** [Current user journeys](product/user-journeys.md)

## 2026-03-07 — R-014 slice 1: RM formatter + reconciliation
- **What:** Added `formatCurrency` via `Intl.NumberFormat('en-MY')`, replaced user-facing MYR labels with RM, and added a reconciliation banner with Use receipt total / Fix charges (fixed Adjustment charge when rate is 0).
- **Why:** Surface silent computed-vs-receipt total mismatches and match Malaysian receipt money formatting.
- **Links:** [Current user journeys](product/user-journeys.md)

## 2026-12-06 — Design & mobile app evaluation spikes (R-011, R-012)
- **What:** Completed `docs/product/r-011-design-spike.md` (prioritized UI/UX recommendations across desktop and mobile) and `docs/product/r-012-mobile-app-spike.md` (PWA vs. Capacitor vs. React Native comparison, recommending PWA first).
- **Why:** Establish clear, prioritized next steps for visual polish and mobile distribution.
- **Links:** `docs/product/roadmap.md` (R-011, R-012), `docs/product/r-011-design-spike.md`, `docs/product/r-012-mobile-app-spike.md`

## 2026-12-06 — Estimate diner count from receipt (R-013)
- **What:** Added `estimateDinerCount` in `src/lib/diner-estimator.ts` with unit tests in `src/lib/diner-estimator.test.ts`, and wired it into `usePeople` and `scan-split-app.tsx` to pre-fill the people count after scanning.
- **Why:** Save diners from manually adding people when splitting a group receipt.
- **Links:** `docs/product/roadmap.md` (R-013)

## 2026-12-06 — Polish mobile capture, onboarding, and Splitlah branding
- **What:** Added a **Take Photo** (`capture="environment"`) camera button in `src/components/scan.tsx`, fixed **Try Sample Receipt** to auto-load the sample receipt, added **Start New Bill** reset and OpenGraph metadata, and added `src/app/icon.svg` for Splitlah.
- **Why:** Improve mobile receipt capture, first-time onboarding, and public portfolio presentation.
- **Links:** `docs/product/roadmap.md` (R-010)

## 2026-12-05 — Add unit tests and project structure audit (R-010)
- **What:** Added colocated unit tests for `parseReceiptData` in `src/lib/receipt-parser.test.ts` using `node:test`, added `"test"` script to `package.json`, enabled `allowImportingTsExtensions` in `tsconfig.json`, and documented the project/docs structure audit in `docs/product/r-010-project-structure-audit.md`.
- **Why:** Establish automated parser verification and prepare the repository structure for public GitHub release.
- **Links:** `docs/product/roadmap.md` (R-010), `docs/product/r-010-project-structure-audit.md`

## 2026-12-05 — GitHub publish safety spike (R-009)
- **What:** Audited tracked files and Git history for secrets and identifying receipt data, added `LICENSE` (MIT) and `.env.example`, and recorded the spike report in `docs/product/r-009-github-publish-spike.md`.
- **Why:** Prepare the repository for safe public release on GitHub.
- **Links:** `docs/product/roadmap.md` (R-009), `docs/product/r-009-github-publish-spike.md`

## 2026-12-05 — Add OCR observability (R-002)
- **What:** Added structured JSON logging for server (`/api/ocr`) and client (`scan.tsx`) OCR requests, recording the engine (`google_vision` or `tesseract`), fallback flag, latency, and error code/class on failure.
- **Why:** Make OCR pipeline health, latency, and fallback behavior visible.
- **Links:** `docs/product/roadmap.md` (R-002)

## 2026-12-05 — Correct duplicate SST on Botanica scans (R-008)
- **What:** Updated `extractExtraCharges` to stop at `tax summary`, ignore `(sst|tax|gst)\s*no` registration numbers, and skip standalone `Sub-Total` amounts so SST 6% is counted once (RM6.23).
- **Why:** Footer tax summaries and registration numbers were being parsed as duplicate charges.
- **Links:** `docs/product/roadmap.md` (R-008), `checks/botanica-receipt.mjs`

## 2026-12-05 — Recover receipt items from grouped prices
- **What:** When existing parsers return zero items, the app pairs consecutive quantity-prefixed dish names with an equal number of standalone prices in reading order. The scan button shows the count from the completed scan.
- **Why:** Some receipts omit table headers and OCR reads several names before their prices.

## 2026-12-04 — Raw OCR text for empty scans
- **What:** Scans that produce no items let users reveal and select the original OCR text, or explain when the engine returned no text.
- **Why:** Users can copy the scan output when reporting a receipt parsing issue.

## 2026-09-30 — Google Vision billing fix
- **What:** Fixed the Google Vision `BILLING_DISABLED` error.
- **Why:** Restore cloud OCR after the billing-disabled response.
- **Links:** `docs/product/roadmap.md` (context)

## Minor updates

- 2026-12-30 — Restored R-018, the existing Assign Items layout design spike, to the current roadmap and added initial layout research.
- 2026-12-21 — Refreshed the roadmap after merging the completed diner-count and emoji-sharing work to main; retained queued product work and recorded the confirmed standalone OCR-test typing issue as R-017.
- 2026-12-20 — Prepared R-005 controller ownership, review gates, and a coding AI brief; retired temporary coordination documents after verified integration.
- 2026-12-20 — Recorded the agreed R-005 diner-count confirmation flow and implementation plan; queued R-015 with a brief for a Malaysian food imagery design spike on the main page. Runtime behavior is unchanged.
- 2026-12-13 — Prepared the R-001 implementation plan, controller checklist, and two AI coding prompts; recorded the accepted session-based monitoring scope. Coordination documents were retired after verified integration on 2026-12-14.
- 2026-12-07 — Updated the roadmap and user journeys against the UI revamp; removed completed backlog cards, clarified the remaining diner-estimate review proposal, and recorded the share-preview gap under R-014.
- 2026-11-30 — Consolidated the product backlog into `docs/product/roadmap.md`.
- 2026-11-30 — Added the project-specific product-management workflow and QA pipeline.
- 2026-11-30 — Clarified that unprioritized roadmap ideas remain unset until product triage.
