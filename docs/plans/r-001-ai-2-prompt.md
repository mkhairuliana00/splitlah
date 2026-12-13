# Copy-ready prompt: AI 2

Implement the CLIENT portion of R-001 (harden OCR fallback) for Scan & Split. You are one of two coding AIs; the controller owns integration and final acceptance. Do the assigned implementation, not just a proposal.

Read `AGENTS.md`, `docs/product-management-workflowv1.md`, `docs/qa-pipeline.md`, and `docs/plans/r-001-ocr-hardening-2026-12-13.md`. The plan owns the shared contract, defaults, and behavior decisions. Read every file in full before editing it; inspect the receipt hook's input contract and all ScanResult callers.

Work in your own isolated workspace based on the latest committed `feature/close-r014-plan-r001` planning revision. Check branch/status first. Use a dedicated feature branch such as `feature/r001-client`. Never change branches in another AI's checkout. If you were given the controller's shared checkout instead of an isolated workspace, stop and report that setup issue before editing. Leave pushing and merging to the human/controller; never merge to main/master.

You own ONLY:
- `src/components/scan.tsx` and `src/components/scan-split-app.tsx`.
- Optional small `src/lib/ocr-client.ts`, `src/hooks/use-ocr-health.ts`, and focused client/health check files, clearly named for your scope.

AI 1 owns `src/lib/types.ts` and the API route. Import the plan's `OcrEngine`, `OcrResult`, and `OcrErrorResponse`; do not duplicate or edit their definitions. You may alias the existing ScanResult export to OcrResult. If your branch lacks AI 1's types, report that build dependency; do not commit placeholders or weaken engine metadata. The controller will integrate AI 1 before your work.

Implement client-only bounded exponential cloud retries (three total attempts; 500/1,000 ms delays; 20-second per-attempt timeout). Respect structured `retryable: false` even on HTTP 500. Only exhausted transient cloud-preferred failure may trigger automatic local fallback; deterministic errors must surface immediately without it. Preserve explicit local OCR and its existing cloud fallback, applying the same cloud error policy without recursive fallback.

Return actual engine metadata on local and cloud results. Keep dynamic Tesseract import and existing word sanitization. Keep downstream onScanComplete/parser errors outside the OCR retry/fallback catch boundary.

Implement monitoring in React memory above Scan's conditional mount. Follow the plan's exact counter/reset rules. Show actionable configuration errors immediately. The third consecutive exhausted cloud-preferred scan triggers an incident log and persistent visible warning, including after successful local fallback transitions to review. Explicit local/manual/reset/navigation does not clear it; cloud success does; refresh naturally resets state. Keep local OCR available. Check warning accessibility and desktop/mobile rendering. Preserve the existing local-to-cloud privacy behavior and avoid unrelated navigation redesign.

No server edits, parser/hook-input changes, dependencies, storage, or edits to roadmap/plans/controller/prompts/current-behavior docs. Ask the controller before changing ownership or contract.

Verify retry limits/classification and session transitions using focused existing-tooling assertions and reversible browser failure injection where useful. Exercise actual local OCR; label mocked cloud evidence and report missing live access honestly. Follow QA gate 2 when the shared types are available; otherwise report the precise dependency and checks you could complete. Do not install a test framework or add production-only failure simulation controls.

Commit your intended files only after required verification passes. If AI 1's missing shared types block gate 2, report the dependency to the controller and keep your implementation uncommitted in your isolated workspace until the shared contract is available; do not bypass the repository's pre-commit gate. Return:
1. Branch/workspace path and commit identifier(s).
2. Changed files and behavior delivered.
3. Exact commands/results and scenario evidence: retries, deterministic failure, threshold, persistence, recovery, engine metadata and downstream callback failure.
4. Dependency blockers, unverified flows, and integration notes.

Do not mark R-001 complete or remove its planning documents. AI 1 is implementing the server contract in parallel; the controller must verify the integrated result.
