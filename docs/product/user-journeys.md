# Splitlah — User Journeys

> Product management artefact documenting the core end-to-end user flows in Splitlah.

## 1. First-Time User (Try Sample Receipt)
**Goal:** Understand how Splitlah works in under 30 seconds without having a receipt on hand.
1. User lands on the empty state and taps **Try Sample Receipt**.
2. The scan view opens and automatically loads the built-in sample receipt (`SAMPLE_RECEIPTS[0]`), hiding the **Take Photo** button.
3. Receipt items, extra charges (SST, rounding), and an estimated diner count (`estimateDinerCount`) are pre-filled.
4. User taps people chips to assign items, reviews the per-person breakdown, and copies the shareable summary.

## 2. Mobile Diner at a Restaurant (Take Photo)
**Goal:** Snap a photo of a paper receipt at the table and split the bill immediately.
1. User opens Splitlah on a mobile browser and taps **Start Scan**.
2. User taps **Take Photo** (`capture="environment"`), which opens the rear camera directly.
3. Splitlah runs Cloud OCR (`/api/ocr` via Google Vision) with automatic local Tesseract.js fallback if needed.
4. Parsed items, extra charges, and estimated diner count populate the bill.
5. User renames `Person 1..N` if desired, assigns shared/individual dishes, and shares each person's total.

## 3. Desktop / Saved Image User (Choose File)
**Goal:** Split a bill from a receipt photo already saved on a phone or computer.
1. User taps **Start Scan** → **Choose File** and selects a receipt image.
2. OCR extracts line items and charges; user reviews or edits any misread item names/prices.
3. User assigns items to diners, adjusts tax/service charge toggles if needed, and copies the settlement summary.

## 4. Manual Entry (Start Without Receipt)
**Goal:** Split a bill when there is no paper receipt or OCR is not needed.
1. User taps **Start without receipt** on the home screen.
2. A blank item row is added immediately.
3. User enters items, prices, extra charges, and people, then assigns and shares the split.

## 5. Starting Another Bill (Reset)
**Goal:** Clear the current in-memory bill and start fresh.
1. User taps **Start New Bill** in the header.
2. Items, assignments, extra charges, and scan state are cleared, and the people list resets to 2 default diners.
