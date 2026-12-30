# AGENTS.md — Scan & Split

> Project rules for AI agents working in this repo. Keep it under ~20,000 chars; include only guidance that changes agent behavior.

## Project Identity

**Scan & Split** — A web app that scans restaurant receipts with OCR and splits bills across people.

**Core job:** Read receipt data through local or cloud OCR, parse it, and help people divide the bill.

## Environment

- **OS:** Windows development environment.
- **Shell:** PowerShell. Use `;` for command chaining, not `&&`.
- **Paths:** Repository root is `C:\Projekt\split`; use Windows paths and quote paths containing spaces.
- **Tooling:** TypeScript, React 19, Next.js 16 App Router, and npm.
- **Command failures:** Diagnose with Windows-native commands; do not retry with Linux-only flags or package managers.

## Start Here

1. Read this file before changing the repo.
2. Follow [Product Management Workflow](docs/product-management-workflowv1.md) for backlog, planning, specs, and delivery records.
3. Follow [QA Pipeline](docs/qa-pipeline.md) gate 2 for required verification.
4. There is no test framework. Run the relevant app flow manually when behavior changes, as described by the QA Pipeline.
5. For receipt flow changes, follow the data flow in Architecture. Do not change `receipt-parser.ts` parsing logic without explicit instruction.

## Architecture (LOCKED — do not change without explicit instruction)

- **Runtime:** TypeScript with React 19 and Next.js 16 App Router.
- **State and persistence:** React state is in-memory only; there is no database or browser persistence. State is lost on refresh.
- **OCR and external calls:** Local OCR uses dynamically imported Tesseract.js. Cloud OCR uses `GOOGLE_VISION_API_KEY` through `/api/ocr`; `/api/ocr` is the only server-side external call. Local OCR does not require the key.
- **UI:** `scan.tsx` passes scan results through `onScanComplete`; `scan-split-app.tsx` is the composition root and wires hooks to section components.
- **Data flow:** `scan.tsx` → `onScanComplete` → `parseReceiptData()` → hooks → section components.
- **Parser boundary:** `receipt-parser.ts` is pure and has no React/DOM dependencies. Components must not import from it directly, except for types.
- **Testing:** No test framework exists. Verification commands and gates are owned by `docs/qa-pipeline.md`.

## Source Layout

- Custom hooks: `src/hooks/`.
- Section components: `src/components/sections/`.
- Shared constants and Tailwind class strings: `src/lib/constants.ts` (`CURRENCY`, `INPUT_CLASS`, `BTN_PRIMARY`, etc.).
- Shared types: `src/lib/types.ts`.

## Documentation Ownership

Keep mutable facts in one authoritative place; do not duplicate lists or counts across docs.

| Fact | Owner | Everywhere else |
| --- | --- | --- |
| Currency and shared Tailwind classes | `src/lib/constants.ts` | Refer to the constants; do not duplicate their values |
| Receipt parsing behavior | `receipt-parser.ts` | Keep this guide to constraints and boundaries |
| Verification commands and gates | `docs/qa-pipeline.md` (`package.json` defines executable scripts) | Refer to the gate; do not duplicate commands or test counts |
| Agent workflow and repo conventions | `AGENTS.md` | Do not restate elsewhere |
| Product backlog and delivery process | `docs/product/roadmap.md` and `docs/product-management-workflowv1.md` | Link to the owner; do not duplicate its process |

## Conventions

- Use functional React components and hooks; do not use class components.
- Use React `useState` and `useMemo` for state and memoization; do not add a state-management library.
- Put custom hooks in `src/hooks/` and section components in `src/components/sections/`.
- Keep shared constants and reusable Tailwind class strings in `src/lib/constants.ts`; shared types go in `src/lib/types.ts`.
- Keep `receipt-parser.ts` pure; components may use its types but must not import its parsing functions.
- Use the `CURRENCY` constant for the hardcoded MYR currency.
- Preserve the dynamic Tesseract.js import; it is loaded only when local OCR runs.
- Update both desktop and mobile render blocks in a section when changing item or charge UI.
- Assign emojis in the existing post-hydration `useEffect`; retain the existing exhaustive-deps suppression for that assignment.
- Pass the memoized `itemsSubtotal` from `useBillSummary` to `useExtraCharges`, not a raw computed value.
- For behavior changes, verify and manually check the relevant flow using `docs/qa-pipeline.md`; no test framework is configured.

## What NOT to Do

- Do not add a state-management library, database, or `localStorage` persistence.
- Do not change `receipt-parser.ts` parsing logic without explicit instruction.
- Do not upgrade dependencies without being asked.
- Do not convert the dynamic Tesseract.js import back to a static import.
- Do not add server-side external calls outside `/api/ocr`.
- Never commit secrets; API keys belong in `.env.local`.
- Do not change only one of the desktop/mobile layouts when changing item or charge UI.
- Do not use `&&` or Linux-only command syntax in PowerShell; do not assume Linux tools or case-sensitive paths exist.

## Workflow

> **Critical pre-execution guardrail:** Before editing files or running task operations, check the current Git branch. If it is `main` or `master`, create and verify a feature branch before proceeding. Direct edits and commits on `main`/`master` are forbidden.

1. Create and switch to a request-specific branch: `git checkout -b feature/<task-name>`; verify with `git branch --show-current` before proceeding.
2. Make the change on that branch. Complete gate 2 in `docs/qa-pipeline.md` before committing.
3. Stage only the files intended for the change (never stage secrets or unrelated files) and commit with a descriptive message.
4. Leave pushing and merging to the human; never merge to `main`/`master`.
5. Remove temporary directories or scratch files created for the task.

If requirements are unclear or a change would violate a locked architecture rule, ask the user before proceeding.

## Acceptance Bar for Kanban Cards

A card is review-ready only when QA Pipeline gate 2 passes and every acceptance criterion in the card body is demonstrably met with real command output in the review summary.
