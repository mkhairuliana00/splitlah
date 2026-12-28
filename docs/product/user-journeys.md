# Scan & Split — User Journeys

> Current branch behavior reviewed against the implementation on 2026-12-21. The interface uses “Scan → Split”; Splitlah remains in some app metadata. Outstanding product work lives in the [roadmap](roadmap.md).

The flow is **start → scan → confirm count → assign/review → share** when scanning produces items. Manual entry skips scanning and count confirmation. Everything stays in memory for the current page session; refreshing loses the bill. Amounts use the shared currency formatter in [`src/lib/utils.ts`](../../src/lib/utils.ts), with currency defined in [`src/lib/constants.ts`](../../src/lib/constants.ts).

## 1. First-Time User (Try a Sample Receipt)

**Goal:** Explore splitting a bill without having a receipt ready.

1. User lands on a focused start screen with **Scan a receipt**, **Try a sample receipt**, and **Or enter items manually**.
2. **Try a sample receipt** opens the scan screen, loads the built-in sample image, and starts OCR automatically. This is a real scan, so extraction time and results depend on the OCR engine.
3. When items are found, **We estimate N people. Is that correct?** appears before the people list is created. **Yes, continue** accepts the estimate. **Change count** reveals **Number of people**, prefilled with the estimate, and **Create people**; the user can submit a whole number from 1 to 20. Invalid input shows an inline error without rounding or clamping. These creation bounds are defined in [`src/lib/constants.ts`](../../src/lib/constants.ts).
4. Confirmation creates exactly that many people and opens the review workspace with items and charges. Assignment and sharing are unavailable until confirmation; no items are assigned automatically. User can still add, remove, and rename people, then follow the shared journeys below. The confirmation limit applies to count-based creation; subsequent Add Person remains available.

## 2. Mobile Diner at a Restaurant (Take Photo)

**Goal:** Photograph a paper receipt at the table and split it immediately.

1. User taps **Scan a receipt**, then **Take photo** on the narrow-screen layout. The file input requests the rear camera; the browser/device controls the capture experience.
2. Before selecting an image, user can expand **Scan settings** to choose **High Accuracy (Google Vision)** or **Offline (Tesseract)**. Cloud is the default. Temporary cloud failures are retried before local fallback; configuration/authentication errors stop with an actionable warning, letting the user explicitly select local OCR. A failed explicitly selected local scan still tries cloud, so selecting local does not guarantee the receipt stays on-device. See the [OCR policy](../architecture.md#fallback-strategy).
3. Selecting the photo starts OCR automatically. The screen shows a receipt preview, progress, and **Cancel**; **Back** also returns to the preceding stage. These navigation controls do not abort an OCR request already running.
4. A successful scan with items opens count confirmation as in journey 1. A valid printed Pax count takes precedence over the item-based estimate. Accepting the suggested count or submitting a custom count opens review with items, charges, receipt details, and the confirmed people list. User corrects the result and follows journeys 5–7.

## 3. Saved Receipt Image (Choose from Files)

**Goal:** Split a bill from an image saved on a phone or computer.

1. User taps **Scan a receipt** → **Choose from files** and selects an image. The mobile camera action is hidden at wider screen sizes.
2. OCR starts immediately; there is no separate scan-submit step. The engine settings and fallback behavior are the same as journey 2.
3. When items are found, user confirms or corrects the diner count as in journey 1. In the workspace, user expands **Receipt details** to correct merchant/date/receipt totals, or edits misread item names/prices before assigning them.
4. On desktop, **Who owes what** and sharing actions appear in the right column. Mobile and tablet layouts use a fixed bottom totals strip with **Review & share**.

## 4. Manual Entry (Enter Items Manually)

**Goal:** Split a bill without using OCR.

1. User taps **Or enter items manually** on the start screen, or **Enter items manually** on the idle scan screen.
2. The workspace opens with a blank item row and the initial two default diners; no diner estimate is shown.
3. User edits the item name/price, adds more items, and adjusts the people list. Expand the charges summary to add percentage charges or edit their labels/rates; amounts are calculated from the item subtotal and are read-only.
4. User assigns items and shares the split using the same flow as a scanned bill. Without a positive receipt total, reconciliation shows the computed equation without claiming a receipt match.

## 5. Assign Individual and Shared Items

**Goal:** Allocate every item and see each person's running total.

1. In **Items View**, user taps a person's chip on an item to assign it; tapping again removes that person. Selecting multiple people splits that item's price equally. **All** assigns the item to everyone.
2. Unassigned items have amber emphasis, and a counter shows how many remain. **Split unassigned equally** assigns only the remaining items to everyone, preserving existing assignments. Completing assignment briefly shows **All items assigned**.
3. User opens an item's **Edit** controls to change its name/price or delete it. Alternatively, **People View** lets the user **Edit** a person's item checkboxes, then **Save** or **Cancel** those draft selections. Each person sees unassigned items and their own saved items. Use **Items View** to assign a shared item to multiple people.
4. Per-person totals update live in the mobile bottom strip or desktop **Who owes what** panel. Extra charges are distributed in proportion to each person's assigned item subtotal.
5. User checks the assignment count before sharing. Sharing remains available with unassigned items; those items are omitted from per-person totals, so the group must finish assignment to allocate the full bill.

## 6. Review Charges and Reconcile the Receipt

**Goal:** Understand differences between the calculated bill and the printed total.

1. User checks the equation showing items + charges = computed total. With a positive receipt total, the banner indicates a match or displays both differing totals.
2. **Fix charges** expands and scrolls to the charges editor. Charges are otherwise collapsed to one summary row. Suspected duplicate labels produce a hint for review; the app does not remove them automatically.
3. User edits charge labels/rates, adds or deletes charges, and checks item prices and receipt details as needed. Positive percentage charges are calculated against the item subtotal; tax-on-service compounding is not supported.
4. If the user chooses **Use receipt total**, the app adds or replaces a fixed **Adjustment** charge for the difference. This aligns the computed amount with the receipt without correcting the underlying OCR or charge interpretation. Later item/charge edits may require another adjustment.
5. User checks that all items are assigned before reviewing each person's final total.

## 7. Review and Share the Split

**Goal:** Send the group its settlement breakdown.

1. User taps **Review & share** or **3 Share**. The share surface opens as a bottom sheet on mobile and a centered dialog on desktop. Closing it returns to the editable workspace.
2. User reviews per-person totals, expands a person's row to see item names, and checks the overall total against the receipt when available.
3. Choose **Receipt format** in the share sheet. The selection applies to the message preview, clipboard, and WhatsApp. **Preview message** reveals the exact message used by **Copy text** and **WhatsApp**. **Copy text** copies the generated message, while **WhatsApp** opens a pre-filled message for the user to send. Merchant/date are included when available.
4. The actual copied/WhatsApp format follows the selected detailed receipt view: itemized per person by default, consolidated totals, or original receipt with assignment status. These views are under **Detailed receipts** on mobile and in the right column on desktop; desktop also offers direct WhatsApp/Copy actions.
5. Shared person labels use the same assigned emojis and current names as the app. Original receipt text retains those emojis for individual and shared assignments. Sharing does not assign new emojis; renaming a person keeps their emoji and updates the message.

## 8. Recover from an Unsuccessful Scan

**Goal:** Continue when OCR fails or produces no usable items.

1. If cloud rejects configuration/credentials or a deterministic request, scanning stops with an error and no automatic local fallback. After temporary cloud failures exhaust retries, local OCR is tried; if both fail, the scan screen shows an error. User can change the file, explicitly select local mode, go back, or enter items manually while the screen is idle.
2. If OCR completes but parsing finds no items, the app opens the workspace with an error. **Show raw OCR text** lets the user inspect and select returned text; if there is none, the app says so.
3. User can add items manually or choose **1 Scan** / **Menu → New scan** to try another image. Returning from scanning before completion preserves the existing workspace, or returns to count confirmation when a count is still pending. A completed scan replaces items/charges and clears assignments; when items are found it asks for fresh count confirmation before replacing the people list. No-item scans bypass count confirmation.
4. A session warning signals repeated cloud degradation or an immediate configuration problem. It stays visible across scan/count-confirmation/review/manual/reset navigation until cloud OCR succeeds or the page refreshes; local OCR remains available. See [session health](../architecture.md#session-health-and-alerts) for the incident threshold and counting rules.

## 9. Start Another Bill (Reset)

**Goal:** Clear the current bill and start fresh.

1. In the workspace or count confirmation screen, user opens **Menu → Start new bill**.
2. When a bill exists, a confirmation warns that the current split will be lost. Cancelling keeps it intact.
3. Confirming clears receipt data, items, assignments, charges, scan status, and any pending count; resets the people list to two default diners; and returns to the start screen.
4. The app requests a browser leave/reload warning when the bill has content and assignments. This does not save the bill; refresh still loses in-memory state.
