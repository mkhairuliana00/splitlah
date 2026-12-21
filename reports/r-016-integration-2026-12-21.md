# R-016 controller review and verification

R-016 is complete on the feature branch. The controller reviewed the worker implementation, its callers and row producer, applied a test-import cleanup, and independently verified the final production build in a separate Orca browser tab. No push, merge to main, deployment, or physical-device validation is claimed.

## Review

- Itemized and consolidated text reuse `person.emoji` and the current name. An empty emoji produces a name without a leading space. Sharing never generates an emoji.
- Original receipt text reuses `row.status`, matching the displayed individual/shared assignment. Its type was narrowed from ReactNode to string to match every producer in `useBillSummary`; the unnecessary runtime fallback and invalid null fixture were removed.
- Preview, clipboard, and WhatsApp still use the same formatter and current selected receipt view. Amount calculation and assignment logic were not changed.
- The controller removed the new test's resolver hook and used direct relative imports for the formatter's runtime dependency chain. This removes the new share-test TypeScript errors without a dependency upgrade or new loader.

## Final command evidence

| Check | Controller result |
| --- | --- |
| `npm test` | 80 passed, zero failed; four focused share formatter cases cover all views, individual/shared/unassigned status, amounts, and empty emoji labels. |
| `npm run lint` | Exit 0; zero errors and the same three existing warnings in the Botanica check and scan effect dependencies. |
| `npm run build` | Exit 0; production compilation, TypeScript build step, and static-page generation succeeded. |
| Standalone `tsc --noEmit` | Exit 1 with four existing errors in `src/lib/ocr-route.test.ts`: installed Node typings lack `registerHooks`, leaving three hook parameters implicitly any. No share-test errors remain. This separate baseline issue remains unresolved. |

The controller reran these checks after the import cleanup. The worker's earlier checks and desktop report were corroborating evidence, not substitutes for the controller checks below.

## Independent browser evidence

The controller started the final production build on port 3107 and used a separate page to avoid interference from a queued worker follow-up on port 3000. Results below come only from the controller-owned page. Input used manual entry, with Nasi Lemak at RM12.50 assigned to Person 1 and Teh Tarik at RM8.00 shared equally. Expected person totals were RM16.50 and RM4.00; bill total was RM20.50.

| Scenario | Result |
| --- | --- |
| Desktop, width 1942 (available height 1289–1330), all three receipt views | Preview equaled the intercepted clipboard argument and decoded WhatsApp URL text; person labels retained their assigned emojis. Totals and original individual/shared statuses matched the inputs. |
| Mobile, 390×844, scale 2 with mobile/touch emulation, all three views through Detailed receipts | The same comparisons passed; document overflow was zero for each view. |
| Rename Person 1 to Mei, mobile, all three views | App labels and all three share outputs showed Mei with the same assigned emoji; amounts and assignments stayed correct. |
| Emoji creation during sharing | Disposable page-only `Math.random` instrumentation observed zero calls across the view checks, including the rename follow-up. |
| Presentation and console | Controller inspected the mobile share-sheet screenshot; preview, labels and actions fit the viewport. Browser console contained no entries. |

Clipboard and `window.open` were intercepted only in the disposable review page. No WhatsApp message was sent. The controller restored page instrumentation and stopped its verification server afterward.

## Limits

No physical phone, screen reader, or OCR engine was re-tested for R-016. Manual entry exercises the same bill-summary and sharing path; OCR/parser behavior was unchanged. The standalone OCR test typing issue above remains outside this delivery. R-005's cap correction evidence is recorded separately in its integration report; R-015 food imagery remains queued.
