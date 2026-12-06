# Scan & Split — Version 1.0.12

**Release Date:** 2026-07-12

## Overview
Scan & Split is a web app that scans restaurant receipts with OCR and splits the bill across multiple people.

## Changelog

### v1.0.12 — 2026-07-12
- **Original Receipt share text:** WhatsApp / Copy Text now generates a shareable plain-text summary when the Original Receipt tab is active, including item names, original prices, assignment status, and totals.

### v1.0.11 — 2026-07-12
- **Editable Receipt Summary:** Restaurant Name and Date are now editable inputs. They default to `-`, auto-populate from OCR, and can be corrected manually.
- **Original Receipt view:** Added a third tab in the Personalized Receipts section that shows a read-only verification card with original (pre-split) prices, assignment status, and totals. Split pairs collapse into one row.
- **Split tracking:** Split items now store `originalPrice` and `splitGroupId` so the Original Receipt view can reconstruct the pre-split state.
- **Share text update:** Restaurant name and date are only included in shared/copied text when they are set (not `-`).

### v1.0.10 — 2026-07-12
- **Fixed hydration mismatch:** Default people now start with empty emojis; random emojis are assigned in a client-only `useEffect` after hydration. This prevents the server/client text mismatch that caused React hydration errors.

### v1.0.9 — 2026-07-12
- **Cleaner price inputs:** Removed the browser's up/down spinner arrows from all number inputs via CSS.
- **Empty price field behavior:** New item prices now start as an empty field instead of pre-filled `0`. Users can type freely; empty values convert to `0` on blur and for math.
- **Random person emojis:** Each new person is assigned a persistent random emoji from a curated "nice" emoji list. Emojis appear next to the person's name in the People list, Assign Items dropdowns, and Personalized Receipts.

### v1.0.8 — 2026-07-12
- **Start without receipt:** Added a bypass link inside the Scan section. Clicking it smooth-scrolls to the People section so users can build a bill manually without uploading a receipt.
- **Empty receipt summary state:** When no items exist yet, the Receipt Summary now shows placeholder values (`Restaurant Name: -`, `Date: -`, `Total Amount Paid: MYR 0.00`) and a helpful message: "Add items below to build your receipt."
- The existing OCR flow remains unchanged; scanning a receipt still auto-populates the summary and hides the placeholder message.

### v1.0.7 — 2026-06-01
- **Share to WhatsApp & Copy Text:** Added two buttons to the Personalized Receipts section. Generates a plain-text bill summary (adapted to the active view) and either opens WhatsApp pre-filled or copies to clipboard with a toast confirmation.

### v1.0.6 — 2026-06-01
- **Personalized Receipts revamp:** Added a toggle between "Personalized Receipts" and "Consolidated List". Removed the cluttered "Extra Charges Share" row from receipt cards. Consolidated List shows a clean sanity-check summary of each person's total with a bold grand total.

### v1.0.5 — 2026-06-01
- **Auto-calculated Extra Charge amounts:** The Amount field in Extra Charges is now read-only and computed automatically from `% of Subtotal × Items Sub Total`. Editing the rate instantly recalculates the amount. Changing item prices also recalculates all extra charge amounts.

### v1.0.4 — 2026-06-01
- **Responsive Extra Charges section:** On mobile (< md breakpoint), extra charge rows now render as vertical cards with labeled inputs (Charge Name, % of Subtotal, Amount). Desktop table layout is unchanged.

### v1.0.3 — 2026-06-01
- **People View toggle in Assign Items:** Added a "People View" tab alongside "Items View". People View shows person cards where each person can see their assigned items (Summary state) or pick/claim items via checkboxes (Edit state). Only items assigned to the person or unassigned are visible in Edit state. Items assigned to other people are hidden. Save/Cancel per card with independent draft state.

### v1.0.2 — 2026-06-01
- **Split Item feature:** Each item in Assign Items now has a "Split" button that divides the item into two equal halves. The original item's price is halved and a new unassigned copy with the same name (appended with " (split)") and halved price is inserted immediately below it. Available in both desktop table and mobile card layouts.

### v1.0.1 — 2026-06-01
- **Responsive Assign Items section:** On mobile (< md breakpoint), item rows now render as vertical cards with labeled inputs instead of a squeezed table. Desktop table layout is unchanged.

---

## Features in This Version (v1.0.12)

### 1. Receipt Upload & Scanning
- Upload any receipt image via file picker
- Use built-in sample receipts for quick testing
- Supports common image formats (JPEG, PNG, etc.)

### 2. Dual OCR Engine with Auto-Fallback
- **Cloud OCR:** Google Vision API (`DOCUMENT_TEXT_DETECTION`) for high accuracy
- **Local OCR:** Tesseract.js running entirely in the browser for offline use
- Automatic fallback to the other engine if the preferred one fails

### 3. Smart Receipt Parsing
- Extracts restaurant name using heuristic scoring
- Detects receipt date (supports multiple formats)
- Parses itemized list with quantity, name, and price
- Identifies extra charges: service charge, SST, tax
- Two-pass parsing: column-aware geometric parsing first, then regex fallback
- Handles stacked receipts (item name and price on separate lines)
- Malaysian receipt heuristics (e.g., "Tax" defaults to 6% SST)

### 4. Bill Splitting — Two Ways to Assign

#### A) Items View (Per-Item Assignment)
- See every receipt item in a table (desktop) or cards (mobile)
- Assign each item to one person via dropdown
- Edit item names and prices manually
- **Split Item:** Divide any item into two equal halves with one click — original and new copy both get "(split)" in their names
- Add new items manually, delete items
- Responsive layout: cards on mobile, table on desktop

#### B) People View (Per-Person Claiming)
- Toggle to People View to see person cards instead of item rows
- **Summary State:** Each card shows only the items assigned to that person, with subtotal
- **Edit State:** Click "Edit" to enter claim mode — check/uncheck items to assign to this person
  - Already-assigned items are checked by default
  - Unassigned items appear as available to claim
  - Items assigned to *other* people are hidden
  - Save to commit changes, Cancel to discard
- Each person card manages its own edit state independently

### 5. People Management
- Add, rename, and remove people splitting the bill
- Default starts with "Person 1" and "Person 2"
- Deleting a person automatically unassigns their items

### 6. Extra Charges
- Add, edit, or delete extra charges (tax, service charge, etc.)
- Custom labels and rates (%)
- **Amount is auto-calculated:** `rate% × Items Sub Total` — read-only, updates instantly when rate or items change
- Extra charges are split proportionally based on each person's item subtotal
- **Responsive layout:** cards on mobile, table on desktop

### 7. Per-Person Summary — Two Views + Share

#### A) Personalized Receipts (cleaned up)
- One card per person showing assigned items with prices
- Subtotal + individual extra charge line items + Total
- Removed clutter: no more "Extra Charges Share" summary row

#### B) Consolidated List (new)
- Simple sanity-check list: person name + their total
- Bold grand total at the bottom
- Quick way to verify the sum matches the receipt

#### C) Share & Copy
- **Share to WhatsApp:** One-click button generates a plain-text bill and opens WhatsApp pre-filled
- **Copy Text:** Copies the same plain-text summary to clipboard with a toast confirmation
- Text format adapts to whichever view is active (itemized or consolidated)

#### A) Personalized Receipts (cleaned up)
- One card per person showing assigned items with prices
- Subtotal + individual extra charge line items + Total
- Removed clutter: no more "Extra Charges Share" summary row

#### B) Consolidated List (new)
- Simple sanity-check list: person name + their total
- Bold grand total at the bottom
- Quick way to verify the sum matches the receipt

### 8. Raw OCR Debug View
- Collapsible section showing the full raw OCR text for transparency

## Tech Stack
- Next.js 16 (App Router)
- React 19 + TypeScript 5
- Tailwind CSS 4
- Google Vision API (cloud OCR)
- Tesseract.js v7 (local OCR)

## Environment
- `GOOGLE_VISION_API_KEY` required for cloud OCR mode
- Local OCR works without any API keys
