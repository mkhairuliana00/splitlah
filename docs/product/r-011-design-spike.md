# R-011 Spike: Design & UX Improvements for Splitlah

> Completed 2026-12-06.

## Goal
Audit the current desktop and mobile UI across scanning, item assignment, extra charges, and summary/settlement, and prioritize high-impact visual and UX improvements.

## Current Flow & Components
- `src/components/scan-split-app.tsx`: Composition root (`Start Scan`, `Try Sample Receipt`, `Start New Bill`, view toggle).
- `src/components/scan.tsx`: File upload, mobile `Take Photo` (`capture="environment"`), sample receipt auto-load.
- `src/components/sections/people.tsx`: Participant list, inline rename, add/delete.
- `src/components/sections/assign-items.tsx`: Desktop table + mobile card list for assigning items to people.
- `src/components/sections/extra-charges.tsx`: Tax/service charge/rounding toggles and values.
- `src/components/sections/receipt-summary.tsx` & `receipts.tsx`: Per-person totals, shareable summary, and receipt metadata.

## Prioritized Recommendations

### P0 — High Impact, Low Effort
1. **Unassigned-item indicator & quick-assign bar:**
   - Highlight unassigned items clearly in `assign-items.tsx` (e.g. subtle amber badge + count in section header) so users don't accidentally leave items out of the split.
   - Add a one-tap **"Split equally"** action per item (and/or for all unassigned items) to speed up shared dishes.
2. **Sticky mobile settlement bar:**
   - On mobile, `receipt-summary.tsx` sits below long item lists. A compact sticky bottom bar showing `Assigned / Total` and a **Jump to Summary** button reduces scrolling.
3. **Clearer OCR engine feedback:**
   - Show a small badge after scanning indicating whether Cloud OCR or Local OCR was used, so users understand why a scan was fast/accurate vs. slower.

### P1 — Medium Impact, Medium Effort
4. **Guided step indicator on first scan:**
   - Show a lightweight 3-step progress pill (`1. Scan` → `2. Assign` → `3. Share`) without locking navigation.
5. **Quick-tap person chips on mobile:**
   - Ensure person assignment chips in `assign-items.tsx` have comfortable 44px+ touch targets and clear active states.
6. **Empty-state polish:**
   - Group the hero CTA (`Start Scan` + `Try Sample Receipt`) with a brief 1-line value prop and a visual preview of the split output.

### P2 — Nice-to-Have / Future
7. **Dark mode / high-contrast receipt mode** for dimly lit restaurants.
8. **Custom bill currency selector** (currently hardcoded to `CURRENCY` = `MYR` in `src/lib/constants.ts`).

## Trade-offs
- **In-memory state:** Keeping state in React memory (`AGENTS.md` rule) means no saved drafts on refresh; **Start New Bill** + clear visual confirmation is the right balance without adding `localStorage` complexity.
- **Desktop + Mobile parity:** Both desktop and mobile render blocks in `assign-items.tsx` and `extra-charges.tsx` must be updated together whenever item/charge UI changes.
