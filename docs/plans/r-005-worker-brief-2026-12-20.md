# Coding AI assignment: R-005 diner count confirmation

You are the implementation AI for Scan & Split. The controller will review your work and integrate it. Read `AGENTS.md`, `docs/product-management-workflowv1.md`, `docs/qa-pipeline.md`, and `docs/plans/r-005-diner-count-confirmation-2026-12-20.md` before editing. Follow the actual Orca Task/Dispatch preamble if this brief is delivered through a dispatched worker.

## Target and scope

Implement R-005 only. Base your work on the controller's current R-005 planning branch, `feature/r005-plan-food-design-spike`, including the latest coordination commit. If Orca assigns a separate workspace that lacks those documents, ask the controller to supply the base before coding; do not silently base on main. Work on a feature branch and report its name. Do not create your own raw Git worktree; the controller/Orca owns workspace placement.

After a scan parses items, present **“We estimate N people. Is that correct?”** before creating the new bill's people list. **Yes, continue** creates the estimate; **Change count** reveals a labelled input and **Create people** button. Only confirmation opens the assignment workspace. Keep the existing estimator unchanged.

Support a valid custom positive integer, including one and counts above 12, without silent clamping or rounding. Reject empty, fractional, nonnumeric, nonfinite, unsafe-integer, zero, and negative values with accessible inline feedback. If a practical upper bound is necessary to prevent excessive allocation, ask the controller before selecting one; do not silently introduce a product limit.

Keep receipt data ready while confirming, and do not rerun OCR or parsing on confirmation. Handle repeated clicks, replacement scans, reset, cancel/back navigation, manual entry, and no-item scan recovery as described in the plan. Retain session OCR warnings in the new stage. Add/remove/rename and item assignment must continue to work after confirmation.

## Ownership and boundaries

You may edit:

- `src/components/scan-split-app.tsx`.
- A small confirmation section under `src/components/sections/`.
- `src/hooks/use-people.ts` and a small shared validation helper if needed.
- Focused colocated tests for new logic, using the existing Node test approach.
- Shared types/constants only if required by the implementation; explain the change.

Ask the controller before expanding scope. Leave the roadmap, plans, changelog, README, and shipped product docs to the controller. Do not modify receipt parsing, estimation heuristics, OCR retry/fallback policy, dependencies, persistence, or R-015. Preserve the current emoji/hydration behavior. Read each runtime file and audit affected callers before editing.

## Verification and return

Follow QA Pipeline gate 2 and run the existing relevant automated checks. Manually verify the plan's mobile/desktop scenarios using Orca's embedded browser when available. Report actual output and observed behavior; distinguish mocked OCR responses from real cloud/local runs. State any unavailable credentials or browser checks instead of claiming they passed. Do not add a test framework or production debug controls.

Commit only intended implementation files on your feature branch. Do not push, merge main, or mark R-005 delivered. Return:

1. Branch and commit hash, with a concise description of changed behavior/files.
2. Commands run, exit codes, test summary, warnings, and failures.
3. Manual scenario results, viewport sizes, whether OCR was real or mocked, and remaining verification gaps.
4. Decisions/questions and any limitations the controller should review.

If dispatched by Orca, ask questions through the provided `ask` mechanism, end your turn while waiting, and report completion through `worker_done`. Otherwise return this summary to the user for the controller; do not invent Task or Dispatch IDs.
