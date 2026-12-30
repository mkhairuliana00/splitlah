# Coding Conventions

## General

- **Functional components only** — no class components.
- **TypeScript everywhere** — no `any` unless absolutely unavoidable.
- **No state management library** — use React `useState` / `useMemo` / `useEffect`.
- **No persistence** — do not add localStorage, cookies, or a database.

## File Organization

| Location | What goes there |
|----------|-----------------|
| `src/hooks/` | Custom hooks (one concern per hook) |
| `src/components/sections/` | Section-level components (one section per file) |
| `src/lib/constants.ts` | Shared constants, Tailwind class strings, emoji pool |
| `src/lib/types.ts` | Shared TypeScript types |
| `src/lib/utils.ts` | Pure utility functions |
| `src/lib/share-text.ts` | Share text generation logic |
| `src/lib/receipt-parser.ts` | OCR parsing logic (pure, no React) |

## Styling

- **Tailwind CSS 4** — no CSS modules, no styled-components.
- **Shared class strings** from `src/lib/constants.ts`:
  - `INPUT_CLASS` — standard text input
  - `INPUT_ITEM_CLASS` — bolder input for item names
  - `BTN_PRIMARY` — dark button
  - `BTN_DANGER` — small red button
  - `BTN_DANGER_LG` — large red button
  - `BTN_ACCENT` — emerald button
  - `BTN_SPLIT` — small sky-blue split button
  - `BTN_SPLIT_LG` — large sky-blue split button
  - `CARD_CLASS` — rounded card container
- **Currency** — always use the `CURRENCY` constant from `constants.ts`, never hardcode `"MYR"`.

## Desktop / Mobile Pattern

Every section that displays tabular data renders two variants:

```tsx
{/* Desktop */}
<div className="hidden md:block">...</div>

{/* Mobile */}
<div className="md:hidden">...</div>
```

When changing item or charge UI, **you must update both variants**.

## Data Flow Rules

1. `scan.tsx` produces a `ScanResult` and passes it up via `onScanComplete`.
2. `useReceiptItems.handleScanComplete` feeds it into `parseReceiptData()`.
3. Items with `quantity > 1` are expanded into individual rows.
4. All downstream UI derives from three sources of truth:
   - `items` — receipt line items
   - `people` — bill splitters
   - `assignments` — `itemId → personId` map
   - `extraCharges` — global charges with label, rate, auto-computed amount

## Share Text Format

`generateShareText()` in `src/lib/share-text.ts` builds the plain-text summary. It switches format based on `receiptViewMode`:

- `"receipts"` — itemized per-person breakdown
- `"consolidated"` — compact `name: total` list
- `"original"` — original receipt verification format

The header includes restaurant name and date when set (not `"-"`).

## Extra Charge Rules

- `amount` is **always derived**: `rate% × itemsSubtotal`, rounded to 2 decimal places.
- The amount input in the UI is **read-only**.
- Extra charges are split **proportionally** across people based on their assigned item subtotal.
- **Unassigned items** are excluded from the proportional sharing denominator.

## Split Item Rules

- Splitting an item creates two rows sharing the same `splitGroupId`.
- `originalPrice` is set on both rows (immutable once set).
- The new row is inserted immediately below the original.
- Both rows get `" (split)"` appended to their name.
- The Original Receipt view collapses split pairs into one row.

## Emoji Assignment

- New people get a random emoji from `NICE_EMOJIS`.
- Default people start with an empty emoji to avoid SSR hydration mismatch.
- Emojis are assigned in a `useEffect` after hydration.
