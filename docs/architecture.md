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
1. `scan.tsx` calls `requestCloudOcr()` in `src/lib/ocr-client.ts`, which POSTs the image as `FormData` to `/api/ocr`.
2. `route.ts` base64-encodes the image and makes one Google Vision `DOCUMENT_TEXT_DETECTION` request, with a 15-second upstream timeout.
3. Success uses the shared `OcrResult` contract: text, word boxes, and actual engine (`google_vision` or `tesseract`). Errors use `OcrErrorResponse`: safe `error`, stable `errorCode`, and `retryable`, with a non-2xx status. HTTP errors and embedded per-image Google errors use the same classification policy in `src/lib/ocr-errors.ts`.
4. `sanitizeWords()` in the client helper filters out words with invalid coordinates. Manual/reset parser input remains text/words only; it is not an OCR result.

### Local OCR (Tesseract.js)
1. Dynamically imported — only loaded when local OCR is selected or as fallback.
2. Runs entirely in the browser; no server involved.
3. Progress (0–100) reported via logger callback.
4. Word bounding boxes extracted from `result.data.words`.

### Fallback Strategy
The preferred engine runs first; engines do not run in parallel. The client makes at most three cloud attempts, waiting 500 ms then 1,000 ms, with a 20-second timeout per attempt. Retryable failures include rate limits, upstream server errors, network failures and timeouts. Structured configuration/authentication failures override the HTTP status: missing/invalid keys, disabled API/billing, and permission/authentication errors stop immediately, show an actionable error and warning, and never trigger automatic Tesseract fallback. Other deterministic request errors also stop without retry/fallback.

After cloud-preferred transient failures exhaust the budget, Tesseract runs once. Explicitly selected local OCR still falls back to cloud if local fails; that cloud call uses the same bounded policy and never loops back to local. Selecting local therefore does not guarantee the image stays on-device. Parsing/callback failures after OCR success do not retry OCR or trigger fallback.

### Session health and alerts

`useOcrHealth` lives in the composition root above the conditional Scan mount. Each cloud-preferred scan that exhausts retries increments the consecutive fallback count once, before Tesseract starts, even if local OCR then fails. The third such scan raises a persistent in-app warning and one structured `ocr_incident` error. Configuration/authentication errors raise a warning immediately. Local/manual scans, navigation, and starting another bill do not clear monitoring; any cloud OCR success clears the count/warning, and refresh resets all session state. Alerts and counters are per page session only, with structured console logs and no external notification service.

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
    ├── DinerCountConfirmationSection (before assignment when items were parsed)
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
| Consecutive cloud fallbacks, incident flag, OCR warning | `useOcrHealth` | All app stages |
| `stage`, pending estimate, confirmation key/guard, `scanError`, `receiptViewMode` | `ScanSplitApp` (local) | Scan, DinerCountConfirmation, Receipts |

## Diner Count Confirmation

When parsing produces items, `ScanSplitApp` retains the receipt data and enters `confirm-count` without applying the estimate to `usePeople`. Assignment, settlement, and sharing render only after confirmation. `DinerCountConfirmationSection` accepts the estimate or validates a custom input through `src/lib/diner-count.ts`. `usePeople.setPeopleCount` validates again before allocation, returns whether the count was applied, and creates exactly the requested list. A synchronous ref guard prevents duplicate confirmation from replacing it twice.

The custom-count bounds are owned by `MIN_CUSTOM_DINER_COUNT` and `MAX_CUSTOM_DINER_COUNT` in [`src/lib/constants.ts`](../src/lib/constants.ts); inputs and allocation use those same bounds. The estimator keeps its existing independent suggestion bounds. Manual entry and no-item scans bypass confirmation. Reset clears pending state; cancelling a replacement scan returns to confirmation if one was pending. Session OCR health remains visible and retains its existing lifecycle. See the [user journey](product/user-journeys.md#1-first-time-user-try-a-sample-receipt) for the controls and input limits.

## Key Design Decisions

- **No state management library** — focused React hooks manage this app's state.
- **No persistence** — refreshing resets everything. This is intentional.
- **Currency is hardcoded MYR** — via the `CURRENCY` constant. Changing it requires updating that constant and share text format strings.
- **Desktop/mobile are separate render blocks** — not CSS-hidden duplicates. Each section renders both a `hidden md:block` and a `md:hidden` variant.
- **`receipt-parser.ts` is pure** — no React, no DOM. It receives raw text + word boxes and returns structured data.
