# R-005: Confirm diner count before creating people

Status: in progress; controller setup is ready, coding AI assignment is pending. [Backlog and acceptance criteria](../product/roadmap.md#r-005--confirm-diner-count-before-creating-people).

## Agreed flow

After OCR produces receipt items, ask: **“We estimate N people. Is that correct?”**

1. **Yes, continue:** create the estimated number of people and open the assignment workspace.
2. **Change count:** reveal a labelled “Number of people” input and **Create people** button. Keep the estimate visible as context; submit only after the user confirms their count.
3. After confirmation, retain the existing add, remove, and rename controls.

Keep this as a dedicated confirmation stage between scanning and assignment, with an inline correction state. Do not expose assignment, settlement, or share actions while the count is pending. Keep session OCR warnings visible here too.

## Scope and boundaries

- Reuse `estimateDinerCount`; keep its current heuristic and estimate bounds.
- Validate a custom count as a finite positive whole number, including one person. Reject empty, zero, negative, fractional, and nonnumeric input with a clear inline error. Do not silently round or clamp user input. Keep this validation in the count submission boundary.
- The current `usePeople.setPeopleCount` clamps all calls to 2–12. Adjust that contract so a confirmed custom count is honoured, while estimation keeps its own existing bounds and reset still explicitly requests two people.
- Keep pending state in React memory. Preserve receipt data through confirmation and correction; confirming must not rerun OCR or parsing.
- Existing initial/default people may remain internal while scanning, but must not be presented as the new bill's confirmed people or used for assignment/share until confirmation.
- Manual entry and scans with no parsed items bypass the estimate prompt and retain their current editing/error recovery paths. A replacement scan resets assignments as today, then requests fresh count confirmation when it produces items.
- No changes to OCR policy, receipt parsing, assignment rules, persistence, or estimation/grouping logic.

## Affected modules and contracts

| Location | Planned change |
| --- | --- |
| `src/components/scan-split-app.tsx` | Add confirmation stage and pending/correction state; remove immediate people creation from scan completion; apply the count once on confirmation; clear pending state on reset, manual entry, and replacement scan. Make navigation/cancel return to the pending stage when appropriate. |
| `src/components/sections/` | Add a small count confirmation section with labelled controls, inline validation, and keyboard submission. |
| `src/hooks/use-people.ts` | Honour a validated confirmed count without the estimator's 2–12 clamp; preserve naming, IDs, emoji handling, and subsequent editing. Audit every setter caller. |
| `src/lib/diner-estimator.ts` | Reuse unchanged; its output is only a suggestion until accepted. |
| `docs/product/user-journeys.md`, `docs/product/features.md` | Update shipped behavior after implementation and verification. |

## Implementation steps

1. Trace scan completion, reset, manual entry, scan cancellation, and count setter callers; capture the current behavior before changing it.
2. Add the pending count stage and correction controls. Keep parsing results ready without creating the new people list.
3. Apply the validated count once and enter review; replace the old “We guessed N people. Adjust?” hint with the confirmed flow. Handle repeated clicks, correction toggles, back navigation, and replacement scans without stale state.
4. Verify the behavior below, update owning product docs, and record delivery in the changelog. Remove R-005 and this temporary plan only when the acceptance criteria are met.

## Verification and completion

Use [QA Pipeline gate 2](../qa-pipeline.md#gate-2--done). Add focused automated checks for any extracted validation/count logic using the repository's existing test approach; no new framework.

Manually check on mobile and desktop:

- Confirm an estimate of four: exactly four people appear only after confirmation; no items are auto-assigned.
- Change four to another count; include one and a count above the estimate's upper bound to catch silent clamping.
- Invalid counts keep the prompt open, preserve the receipt, explain the error, and create no people.
- Keyboard and touch can reach both actions, submit the count, and discover validation feedback.
- Scan using cloud and local OCR, including the sample entry point; confirmation itself makes no OCR request.
- Reset while pending, cancel a scan while a count is pending, and rescan an existing bill. No stale count bypasses confirmation or applies twice.
- Empty/unparseable scans and manual entry retain existing recovery paths. Add/remove/rename and item assignment work after confirmation.
- Session OCR warnings stay visible through the new stage and retain their current reset/recovery policy.

Record actual check results at delivery; this plan does not claim verification of future behavior.

## Controller and coding AI coordination

Use one coding AI for this change: the stage, confirmation controls, and count setter are tightly coupled. The controller owns scope, decisions, review, integration, and final acceptance. The coding AI owns the runtime implementation and focused checks described in the [worker brief](r-005-worker-brief-2026-12-20.md).

Orca tracking on this machine: Run `run_5e6fef607f09`, Task `task_9b374706e300` (ready, not dispatched). Dispatch, worker identity, workspace, and implementation branch remain unassigned until the user enlists the AI.

| Step | Owner | Status / required evidence |
| --- | --- | --- |
| Prepare assignment | Controller | Ready; waiting for the user-enlisted AI's Orca identity. |
| Implement and verify | Coding AI | Pending assignment; report branch, commit, changed files, actual command results, manual checks, and limitations. |
| Review | Controller | Pending worker result; inspect every affected caller and diff, especially stage transitions, stale pending state, exact custom counts, duplicate confirmation, and OCR warning visibility. Send review fixes back to the worker. |
| Integrate and accept | Controller | Pending successful review; integrate on a feature branch, verify any gaps or integration changes, update owning docs, and retire the completed roadmap card and temporary coordination files. |

- Record the Orca Run, Task, Dispatch, workspace, and branch here when an actual worker is assigned; do not invent identifiers or treat an ordinary chat as a tracked worker.
- The controller does not edit runtime files while the coding AI owns them. The coding AI leaves roadmap, plan, changelog, and shipped product docs to the controller.
- R-015 remains queued and independent. Its imagery/design work is not part of this assignment.
- Delivery is a reviewed feature branch. Pushing or merging this new change to main is outside the coding AI's assignment.
