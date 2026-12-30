# Product Management Workflow

> Adapted from the shared product-management workflow for Scan & Split. Keep process proportional to the change: if a rule costs more than the change, skip it and say so.

## Documents and ownership

| Document | Owns |
| --- | --- |
| `docs/product/roadmap.md` | Unfinished product work and ideas already retained for consideration |
| `docs/plans/<short-description>-YYYY-MM-DD.md` | Approach and progress for one larger change; temporary |
| `docs/architecture.md`, `docs/conventions.md`, `docs/setup.md` | Current architecture, code contracts/conventions, and setup behavior |
| `docs/qa-pipeline.md` | Verification commands, gates, and test rules |
| `docs/changelog.md` | Completed delivery and maintenance notes |
| `VERSION.md` | Versioned release information and user-facing release history |
| `docs/runbook/`, `reports/` | Operational procedures and durable run evidence, only when a task needs them |

Each fact has one owner; link elsewhere rather than copying it. `package.json` is the executable truth for npm scripts. Test commands and verification rules live only in `docs/qa-pipeline.md`. Code history lives in Git, not documentation. Do not duplicate detailed release notes in `docs/changelog.md` and `VERSION.md`.

## Roadmap format

`docs/product/roadmap.md` is the single project backlog. Roadmap items use stable IDs and include:

```markdown
### R-012 — <short title>
- **Status:** todo | in_progress | blocked
- **Priority:** high | medium | low
- **Objective:** <one or two sentences>
- **Acceptance:** <checkable criteria>
- **Plan:** <link, if one exists>
- **Notes:** <blocker and resume condition, or progress and remaining steps>
- **Decision needed:** <only if an unresolved decision blocks work>
```

Statuses mean exactly this: `todo` is agreed but not started (including worthwhile retained ideas); `in_progress` has started and Notes says what remains; `blocked` cannot proceed and Notes records why and what must change. A decision flag is not approval. Keep priority unset when the user or product owner has not assigned one; do not guess. Once prioritized, use `high`, `medium`, or `low`. Completed items are removed from the active backlog; the changelog records delivery.

## The workflow

### 1. Intake: update the backlog

Read `docs/product/roadmap.md` before selecting project work. Add a new request or confirmed bug, or update an existing item instead of duplicating it. Label suspected bugs unverified; do not present guesses as confirmed. Recording an idea does not authorize implementing it or broadening the user’s request. For workflow-maintenance and typo-only changes, no backlog item is needed; at most, add a minor changelog line.

### 2. Plan only when needed

A plan in `docs/plans/` is required when a change touches more than one module, changes a contract or data format, is a refactor, or is expected to take more than about an hour. Otherwise, the backlog item’s Acceptance field is the plan.

A plan contains the backlog ID, scope and non-goals, affected modules and contracts, steps, verification by reference to `docs/qa-pipeline.md`, and completion criteria. Keep it proportional; do not copy specs into the plan.

### 3. Implement

Set the backlog item to `in_progress`. Keep progress, remaining steps, and blockers in the plan, or in the backlog Notes when there is no plan. Do not create a separate `HANDOFF.md`. Update the backlog and plan when scope, priority, dependencies, or decisions change, not only at the end. Verify while iterating using gate 1 in `docs/qa-pipeline.md`.

### 4. Verify and update specifications

Run the done gate in `docs/qa-pipeline.md` (gate 2; gate 3 for refactor slices). Update the owning docs for any behavior or contract change. File durable run evidence in `reports/` or a runbook only when the work requires it. Report any check that could not run.

### 5. Record and retire

Record completed work in `docs/changelog.md`; proposed work is not delivery. Remove the completed backlog item and delete its temporary plan in the same change, then fix links that pointed to them. Keep a plan until the final slice of a multi-slice refactor. Update `VERSION.md` only when making a versioned release; avoid duplicating its release details in the development changelog.

## Changelog format

Markdown, newest first. Use dated headings as the index; do not add a summary table or commit hashes.

For a feature, fix, pivot, or incident:

```markdown
## YYYY-MM-DD — <short title>
- **What:** <one sentence>
- **Why:** <problem solved or insight gained>
- **Links:** <owning docs or evidence, if any>
```

For pivots, incidents, and changes to core architecture or data guarantees, also include `Context` and `Consequences`. For maintenance, documentation-only edits, cosmetic work, and other changes without runtime behavior, add one line under `## Minor updates` at the bottom, without a heading for each item:

```markdown
- YYYY-MM-DD — <what changed>
```

Use one entry per delivery, not per component. Link evidence rather than embedding it. Correct factual errors in place and mark them `(corrected YYYY-MM-DD)`.

## Refactors

A refactor changes structure without changing behavior. It needs a backlog item and a plan containing the goal, invariants (no behavior/spec/contract changes), a baseline approach, and ordered slices small enough to verify independently.

1. Capture the QA baseline before the first slice, following gate 3 in `docs/qa-pipeline.md`.
2. Verify and commit each slice independently on the task branch.
3. Test edits are limited to renames and moves. If a slice needs another test or spec change, stop and split it out as a behavior change.
4. Mark finished slices in the plan. Each slice may get a Minor changelog line; the final slice gets one Entry for the whole refactor, then the plan and backlog item are retired.

## Edge cases

- **Partial delivery:** record only what shipped. Keep the backlog item and update its plan, or move the remainder to a new item before deleting the plan.
- **Deferral:** keep the item as `todo` with a review condition in Notes, or remove it if it is no longer worth keeping.
- **Cancellation:** preserve requirements that remain relevant, then remove the item and plan. Do not log work that never shipped.
- **Pivot:** describe the abandoned approach in the Context line of the entry that replaced it. Do not create backlog items for work you decided not to do.
- **Before editing code:** read the file being edited in full and verify current behavior in code, not in an old plan or report.

## Checklist

- [ ] `docs/product/roadmap.md` read; backlog item added or updated with acceptance criteria when applicable
- [ ] Plan written if the change meets the threshold in step 2
- [ ] Status kept current (`in_progress` while working)
- [ ] QA gate in `docs/qa-pipeline.md` completed; any unavailable check reported
- [ ] Owning documentation updated; durable evidence filed if needed
- [ ] Changelog entry or Minor line added for completed work
- [ ] Completed backlog item removed and temporary plan deleted; links fixed
