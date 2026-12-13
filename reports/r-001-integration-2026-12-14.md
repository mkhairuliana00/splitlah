# R-001 integration review and verification

Date: 2026-12-14. Controller branch: `feature/close-r014-plan-r001`. Both coding contributions were reviewed and integrated; pushing and merging to main remain with the human.

## Review outcome

The server contribution supplies the shared success/error types, safe provider classification, engine metadata, structured logs and upstream timeout. The client contribution supplies bounded retries, conditional fallback, session health state and warnings above the conditional Scan mount. The client branch already included the server contribution, so integration preserved both in order without duplicate changes.

Controller review corrected these gaps and added focused regression assertions:

- Response-body aborts/network errors were swallowed as invalid JSON, preventing retries after a body-read timeout. Transport failures now reach the retry classifier.
- Client configuration warnings omitted invalid-key, disabled-API and bare HTTP authentication codes. These now receive actionable configuration guidance.
- Server classification relied on messages for some configuration errors. Structured service-disabled, expired/invalid-key and key-restriction reasons now override transient HTTP status; deterministic provider rejections also remain non-retryable when wrapped in 5xx.
- Some malformed provider entries could become fabricated empty successes. Arrays, invalid error entries and non-string text now produce a controlled protocol error. Valid no-text responses remain successful.
- Incident wording now describes retries failing without claiming all failures are connectivity problems or guaranteeing local OCR succeeds.

No parser behavior, dependency versions, persistence, or server-side external-call locations changed. `ScanResult` remains the receipt hook's text/words input; actual OCR completion uses `OcrResult` with engine metadata. This preserves synthetic bill reset input without inventing an engine.

## Command evidence

Required verification follows [QA Pipeline gate 2](../docs/qa-pipeline.md#gate-2--done). The initial test attempt failed because the checkout's dependency directory was empty; `npm ci` restored the lockfile-defined packages without changing package files. All results below are after restoration and integration.

| Check | Result |
| --- | --- |
| `npm test` | Exit 0; 65 passed, 0 failed, 0 skipped. Covers classification, route envelopes, client retry/timeout policy, session transitions, and existing parser/diner assertions. |
| `npm run lint` | Exit 0; 0 errors, 3 existing warnings: unused `summary` in `checks/botanica-receipt.mjs`, missing `loadSample` and `handleScan` effect dependencies in `scan.tsx`. |
| `npm run build` | Exit 0; Next.js 16.2.4 production compilation, TypeScript and page generation completed. |
| `git diff --check` | Passed. |

Node emits the existing module-type detection warning when running TypeScript assertions; module configuration was not changed for this delivery.

## App evidence

Browser: Orca embedded browser against the integrated local dev app. Used the built-in Colombo receipt image. Fault injection intercepted only this disposable page's fetch/Worker/UUID behavior and was restored after each check or discarded on reload; no production simulation controls or secret values were added.

| Scenario | Observed result |
| --- | --- |
| Real Google Vision scan | Reached review. Server logged `ocr_request`, engine `google_vision`, status `ok`, upstream 200, wordCount 147. Recovery response separately confirmed engine `google_vision`, text length 690, wordCount 147. |
| Three degraded cloud-preferred scans | Simulated structured HTTP 503 responses; nine cloud attempts total. First scan attempts were about 512 ms then 1,013 ms apart. Each scan then used real Tesseract successfully, with no parallel engine work. |
| Threshold and review persistence | Exactly one `ocr_incident` at consecutiveFallbacks 3. Warning remained visible after the third real local fallback reached review. |
| Explicit local success during incident | Real Tesseract succeeded; zero additional cloud calls; warning remained visible. |
| Billing error wrapped in HTTP 503 | Simulated `BILLING_DISABLED`, retryable false. One cloud attempt, zero local attempts, immediate actionable configuration warning. |
| Manual entry and bill reset | Configuration warning remained in manual review and after confirming Start new bill. |
| Cloud recovery | Subsequent real cloud scan returned 200 and cleared the warning. Reducer assertions verify count and incident flag reset as well. |
| Refresh | Reload returned to the initial start screen without a session warning; page fault-injection state was also discarded. |
| Downstream callback/parser failure | Mock cloud success plus temporary UUID failure during item preparation: one cloud call, downstream error log and visible preparation error, no local fallback. |
| Local failure then cloud success | Forced Worker construction failure, mock cloud success: one local attempt, one cloud call, review reached. |
| Local failure then exhausted cloud failure | Forced Worker failure plus mock transient cloud errors: one local attempt and three cloud calls; controlled error, no recursive local retry. |
| Exhausted cloud then local failure | Three mock cloud failures followed by one forced Worker failure; controlled error. Counting remains before the local attempt. |
| Desktop/mobile warnings | Inspected warning layouts at widths 1280 and 390; mobile document width stayed 390 with no horizontal overflow. Checked mobile incident warning in review and configuration warning in scan, plus desktop configuration warning. |

Route/classification assertions additionally cover 401/403, missing key/image, 429, HTTP 5xx, network/timeout, embedded Google errors in HTTP 200, malformed payloads, safe logs/messages, and valid empty OCR. Client assertions cover retry recovery and limits, timeout during fetch/body reading, deterministic overrides and malformed success responses.

## Limits

Provider error paths were simulated rather than induced in the real Google account. Real cloud success and real Tesseract success were both exercised. Desktop/mobile checks used browser viewports; no new physical-phone validation was performed. Alerts remain per page session with console logs, as agreed; they are not external operational notifications. OCR extraction quality and receipt parsing accuracy were outside this change.

R-001 meets its acceptance criteria. Current behavior is owned by [architecture](../docs/architecture.md#ocr-pipeline) and [user journeys](../docs/product/user-journeys.md); the completed roadmap item and temporary coordination documents are retired with this integration.
