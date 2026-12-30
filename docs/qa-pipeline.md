# QA Pipeline

`package.json` defines the available scripts. This document owns verification commands and gates. There is currently no automated test framework; use the commands and manual checks below, and report any check that could not run.

## Gate 1 — Iteration

Run `npm run lint` while iterating on code changes. Add focused manual checks for the behavior being changed. Avoid running the production build after every small edit unless the change affects build behavior or the final gate is due.

## Gate 2 — Done

Before declaring a code change complete, run:

```powershell
npm run lint
npm run build
```

Manually verify the acceptance criteria in the app. For item or charge UI changes, check both desktop and mobile layouts. For OCR changes, exercise the applicable local Tesseract and cloud `/api/ocr` flow; if credentials or network access are unavailable, state that limitation instead of claiming that flow was verified.

If PowerShell blocks the `npm` shim or the configured npm entry point cannot run, the project-local Windows binaries can verify the same scripts:

```powershell
.\node_modules\.bin\eslint.cmd
.\node_modules\.bin\next.cmd build
```

Report when using this fallback, along with any environment or network limitation. The Next.js production build may need network access to retrieve the configured Google Fonts.

## Gate 3 — Refactor slice

Before the first refactor slice, record a baseline of the affected behavior using manual checks and existing build/lint results. For each slice, verify the same behavior before and after, run gate 2, and commit the slice independently. A behavior, contract, or spec change is not a pure refactor; split it from the refactor and verify it as a normal change.

## Reporting

Summarize the exact checks that passed and failed. Keep durable run evidence in `reports/` or the relevant runbook only when the task requires persistent evidence; do not put test counts or copied command output in unrelated docs.
