# R-005 controller review and verification

The controller reviewed all six implementation files and count-setter callers, then fast-forwarded the implementation into the controller feature branch. No code defects were found during review and no runtime edits were needed after worker verification.

## Delivered acceptance

| Criterion | Evidence |
| --- | --- |
| Review the estimate before creating people | Dedicated `confirm-count` stage; worker observed the estimate prompt after real Google Vision and local Tesseract scans, including the sample flow. |
| Accept or correct the estimate | Worker browser checks created exact counts of 1, 5, and 13; the follow-up created exactly 200 unique people through the real custom-count form. |
| Reject invalid input without clamping | Automated boundary checks and browser checks for empty, 0, -3, 2.5, 201, unsafe-integer input, and scientific notation. Inline feedback kept confirmation pending. |
| Wait before assignment/sharing | Separate confirmation render excludes the assignment workspace, settlement controls, and share sheet; browser checks found no automatic assignment. All five mocked items remained unassigned after count creation. |
| Prevent stale or duplicate confirmation | Worker checked replacement scans, pending-scan cancellation, reset, manual entry, and empty/error recovery. Three synchronous estimate clicks created four people with four emoji calls; three synchronous custom submissions created seven people with seven emoji calls. |
| Keep editing and OCR health working | Worker verified add/remove/rename, assignment, persistent OCR warnings, and no additional OCR on confirmation. At 200 people, adding reached 201, rename worked, delete returned to 200, and assignment changed the unassigned count from five to four. |

## Commands and browser evidence

The implementation worker reported `npm test` with 76 tests passed and zero failed, ESLint exit 0 with three pre-existing warnings, and the production Next.js build exit 0. The controller accepted these checks on the identical integrated runtime tree; only documentation changed afterward. The existing lint warnings concern the unused Botanica check variable and two scan effect dependencies.

Initial browser verification used Orca at 1280×800 and 390×844 with real cloud and local OCR. Empty/error edge cases used mocked responses. The controller-requested follow-up used a production server on port 3106, mocked `/api/ocr`, and disposable page-only random-call instrumentation. These focused checks reported:

- Triple estimate clicks: four people, four random calls, one OCR request.
- Triple custom submissions: seven people, seven random calls; one additional OCR request for that scan and none for confirmation.
- Maximum count: 200 unique people, 200 random calls; one additional OCR request for that scan and none for confirmation.
- No console errors in the follow-up. Desktop document width was 1265 at a 1280 viewport; mobile document width was 390 at a 390 viewport, with no horizontal page overflow.

## Review decisions and limits

Custom count creation now accepts whole numbers from 1 through 20, with shared bounds in `src/lib/constants.ts` and validation before people-array allocation. The user replaced the initial controller-selected maximum of 200 with 20 after the initial integration checks above. Values are rejected rather than rounded or clamped. The estimator retains its existing bounds and logic. Later manual Add Person remains available; the creation limit is not a total roster cap.

### User-requested cap correction

The replacement coding AI verified the committed cap change: exact 20 is accepted and 21 and 200 are rejected. It reported 81 passing tests, lint with zero errors and the same three pre-existing warnings, and a successful production build. That test total includes the saved share formatter tests present in the workspace; it is not evidence that R-016 browser verification is complete. A focused Orca browser check used a proxy with mocked OCR: submitting 21 showed the inline 1-to-20 range error, then submitting 20 created exactly 20 people. The proxy observed one OCR request for the scan and no extra request for confirmation. The earlier 200-person results above are historical checks of the initial implementation, not the current accepted limit.

No physical phone or screen-reader check was performed. The worker observed existing clipping/internal horizontal scrolling of person labels in the mobile settlement strip; this was not a page-width overflow or a new R-005 defect. No changes to that strip were included.

R-005 is complete on the feature branch. R-015 food imagery remains queued. No push, production deployment, or merge to main is claimed by this report.
