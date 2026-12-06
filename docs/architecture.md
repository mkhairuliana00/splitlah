# Architecture

## Overview

Scan & Split is a Next.js 16 (App Router) app with no backend database. All state lives in React hooks on the client. The only server-side code is a single API route that proxies images to Google Vision.

## Data Flow

```
User uploads image
       │
       ▼
┌─────────────────────┐
│   Scan Component    │  ── chooses Cloud OCR or Local OCR
│   (scan.tsx)        │     (preferred mode + lazy fallback)
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│   receipt-parser    │  ── converts raw OCR text + word boxes
│   (src/lib/)        │     into items, extra charges, summary
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  useReceiptItems    │  ── items, receiptSummary, ocrText
│  usePeople          │  ── people, newPersonName
│  useAssignments     │  ── assignments, viewMode, edit state
│  useExtraCharges    │  ── extraCharges (amounts auto-derived)
│  useBillSummary     │  ── all memoized computed values
│  useShare           │  ── copyToast, share handlers
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  scan-split-app.tsx │  ── composition root: wires hooks to sections
└─────────────────────┘
       │
       ▼
┌──────────────────────────────────────────┐
│  ReceiptSummarySection                   │
│  PeopleSection                           │
│  AssignItemsSection  (items / people)    │
│  ExtraChargesSection (desktop / mobile)  │
│  ReceiptsSection     (3 view modes)      │
└──────────────────────────────────────────┘
```

## OCR Pipeline

### Cloud OCR (Google Vision)
1. `scan.tsx` POSTs the image as `FormData` to `/api/ocr`.
2. `route.ts` base64-encodes the image and calls Google Vision `DOCUMENT_TEXT_DETECTION`.
3. Response includes full text + per-word bounding boxes.
4. `sanitizeWords()` filters out words with invalid coordinates.

### Local OCR (Tesseract.js)
1. Dynamically imported — only loaded when local OCR is selected or as fallback.
2. Runs entirely in the browser; no server involved.
3. Progress (0–100) reported via logger callback.
4. Word bounding boxes extracted from `result.data.words`.

### Fallback Strategy
The preferred engine runs first. Only if it rejects does the fallback engine start. This avoids wasting resources running both in parallel.

## Parsing Strategy

Both OCR engines feed the same client-side parser. It compares items recovered from word positions under table headers with items recovered from raw text under a recognized header. It uses the result with more items and favors the column result on a tie.

If both return zero items, the parser also checks for groups of quantity-prefixed names followed immediately by standalone prices. It pairs them in reading order when the counts match and skips ambiguous groups. See the [parser implementation](../src/lib/receipt-parser.ts) and the [Botanica receipt check](../checks/botanica-receipt.mjs).

The parser also extracts:
- **Restaurant name** — heuristic scoring of top lines
- **Date** — common formats (DD/MM/YYYY, YYYY-MM-DD, etc.)
- **Extra charges** — service charge, SST, tax (standalone "Tax" defaults to 6% SST per Malaysian convention)
- **Total** — from "Grand Total" / "Total Amount" / "Amount Due" lines

## Component Hierarchy

```
page.tsx (server)
└── ScanSplitApp (client, composition root)
    ├── Scan
    ├── ReceiptSummarySection
    ├── PeopleSection
    ├── AssignItemsSection
    │   ├── Items View (desktop table + mobile cards)
    │   └── People View (checkbox grid per person)
    ├── ExtraChargesSection
    │   ├── Desktop table
    │   └── Mobile cards
    └── ReceiptsSection
        ├── Personalized Receipts (per-person itemized)
        ├── Consolidated List (name: total)
        └── Original Receipt (verification, split pairs collapsed)
```

## State Ownership

| State | Hook | Consumer Sections |
|-------|------|-------------------|
| `items`, `receiptSummary`, `ocrText` | `useReceiptItems` | ReceiptSummary, AssignItems, Receipts |
| `people`, `newPersonName` | `usePeople` | People, AssignItems, Receipts |
| `assignments`, `viewMode`, edit state | `useAssignments` | AssignItems, Receipts |
| `extraCharges` | `useExtraCharges` | ExtraCharges, Receipts |
| `perPersonSummary`, totals, `originalReceiptRows` | `useBillSummary` | Receipts, share text |
| `copyToast` | `useShare` | Receipts |
| `scanView`, `scanError`, `receiptViewMode` | `ScanSplitApp` (local) | Scan, Receipts |

## Key Design Decisions

- **No state management library** — 6 focused hooks are sufficient for this app's scope.
- **No persistence** — refreshing resets everything. This is intentional.
- **Currency is hardcoded MYR** — via the `CURRENCY` constant. Changing it requires updating that constant and share text format strings.
- **Desktop/mobile are separate render blocks** — not CSS-hidden duplicates. Each section renders both a `hidden md:block` and a `md:hidden` variant.
- **`receipt-parser.ts` is pure** — no React, no DOM. It receives raw text + word boxes and returns structured data.
