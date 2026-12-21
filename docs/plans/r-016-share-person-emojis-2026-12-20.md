# R-016: Match shared person emojis to the app

Confirmed bug: `src/lib/share-text.ts` hardcodes a person icon for itemized text and omits person emojis in consolidated text; original sharing uses emoji-free `statusText` from `useBillSummary`.

## Approach and ownership

The existing coding AI owns the runtime fix; the controller owns review, docs, and acceptance. Finish the R-005 cap correction as its own commit, then fix this bug in a separate commit on the current feature branch.

1. Audit the formatter's callers and source data. Reuse `entry.person.emoji` with the current name in itemized and consolidated views; for original rows reuse the emoji-bearing assignment status already displayed by the app. Never randomize during sharing.
2. Add focused formatter regression coverage using distinct assigned emojis across views, including shared original-row assignment. Preserve amount formatting and selection behavior.
3. Verify with QA Pipeline gate 2 and browser checks comparing app labels with preview, captured clipboard text, and decoded WhatsApp text for each view. Capture the outgoing message without sending it to another person.
4. Controller reviews and records actual results, updates the sharing journey, removes the completed backlog card, and retires this plan.

Scope: `src/lib/share-text.ts`, focused tests, and the smallest supporting import/data change if needed. No emoji reassignment, parser logic, OCR policy, dependency, persistence, or R-015 changes.

## Controller review — 2026-12-21

- Confirmed that preview, clipboard, and WhatsApp call the same formatter. Itemized and consolidated labels can reuse `entry.person.emoji`; original rows already carry the displayed emoji-bearing `status` from `useBillSummary`.
- Requested removal of the unnecessary status fallback and its null-status test fixture: `OriginalReceiptRow.status` is a required string, and the producer supplies it for individual, shared, and unassigned rows.
- The retry AI is still performing browser checks. Acceptance remains pending its final runtime diff, gate 2 results, and comparisons of app labels, preview, captured clipboard, and decoded WhatsApp payload in all three views. Do not record R-016 as delivered yet.
- The R-005 custom-count correction is complete and verified independently; its current documentation records the user-selected limit and labels prior larger-count checks as historical.
