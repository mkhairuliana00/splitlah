# Copy-ready prompt: AI 1

Implement the SERVER portion of R-001 (harden OCR fallback) for Scan & Split. You are one of two coding AIs; the controller owns integration and final acceptance. Do the assigned implementation, not just a proposal.

Read `AGENTS.md`, `docs/product-management-workflowv1.md`, `docs/qa-pipeline.md`, and `docs/plans/r-001-ocr-hardening-2026-12-13.md`. The plan owns the shared contract, defaults, and behavior decisions. Read every file in full before editing it.

Work in your own isolated workspace based on the latest committed `feature/close-r014-plan-r001` planning revision. Check branch/status first. Use a dedicated feature branch such as `feature/r001-server`. Never change branches in another AI's checkout. If you were given the controller's shared checkout instead of an isolated workspace, stop and report that setup issue before editing. Leave pushing and merging to the human/controller; never merge to main/master.

You own ONLY:
- `src/app/api/ocr/route.ts`.
- OCR type additions to `src/lib/types.ts` exactly as specified in the plan.
- Optional small `src/lib/ocr-errors.ts` classification helper and focused server/classification check files, clearly named for your scope.

Implement structured `OcrErrorResponse` on all route errors, `OcrResult` with actual engine on success, classification of both HTTP Google errors and embedded per-image errors, deterministic config/auth overrides, and a bounded upstream timeout. Preserve useful provider codes without exposing keys, images, receipt text, or raw upstream bodies. Keep structured logs useful. The server performs one Google request per incoming request; AI 2 owns retries.

No client edits, parser changes, new dependencies, storage, new server external-call locations, or edits to roadmap/plans/controller/prompts/current-behavior docs. If a contract or ownership change is needed, report it to the controller before crossing the boundary. Do not weaken the shared contract to make a local check pass.

Verify classification with focused existing-tooling assertions, covering 401/403, billing/permission overrides, missing key/image, 429/5xx, network/timeout, embedded Google errors, malformed responses and success with engine. Follow QA gate 2 for your completed slice; distinguish fixture/mocked checks from actual Google OCR. Do not claim unavailable live checks passed. Keep scope small and do not install a test framework.

Commit your intended files on your feature branch after required verification. Return:
1. Branch/workspace path and commit identifier(s).
2. Changed files and behavior delivered.
3. Exact commands/results and concise manual or assertion evidence, with unavailable checks labelled.
4. Any contract questions, remaining issues, or integration notes.

Do not mark R-001 complete or remove its planning documents. AI 2 is implementing the client against your documented types in parallel.
