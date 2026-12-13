# R-001: Harden OCR fallback

Backlog: [R-001](../product/roadmap.md#r-001--harden-ocr-fallback-logic). Status: planning complete; coding not started.

## Scope and decisions

The user accepted session-based monitoring. Implement the discussed baseline: warn immediately for deterministic cloud configuration/authentication failures; treat the third consecutive cloud scan requiring Tesseract fallback as an incident. Alerts are visible in the app and recorded through structured error logs. No external alert service is included.

- Session means the lifetime of `ScanSplitApp`: React memory only; refresh resets monitoring.
- Count once per cloud-preferred scan whose transient failures exhaust the retry budget, immediately before attempting Tesseract. Count even if Tesseract subsequently fails. Individual retries do not count as scans.
- A successful cloud OCR call resets the consecutive count and clears the incident/configuration warning. Explicitly selected local scans, manual entry, navigation, and starting another bill neither increment nor clear it. Deterministic cloud failures do not increment the fallback count.
- At count >= 3, emit a structured incident error on threshold crossing and retain a visible warning until cloud OCR succeeds. Local scanning remains available. Configuration/authentication failures show an immediate actionable error and persistent warning; no automatic local fallback for them.
- Every successful OCR result contains its actual engine. Manual/reset parser input is not an OCR result and must not be labelled with a fabricated engine.

Engineering defaults for this implementation: three cloud attempts total, 500 ms then 1,000 ms delays, 15-second upstream request timeout and 20-second client timeout per attempt. Retries belong to the client only; the server makes one upstream request per incoming request. These are bounded implementation choices, not measured service-level guarantees. An aborted browser request cannot guarantee upstream work stops.

Preserve the existing explicitly selected local flow, including cloud fallback if local fails. That cloud call uses the same retry/error rules, but does not count as cloud-preferred degradation. Any cloud success clears monitoring. Retain the current privacy disclosure about local-to-cloud fallback.

Non-goals: parsing changes, public-launch architecture, persistence, cross-user metrics, notifications, dependency upgrades, OCR quality tuning, and broad cancellation/navigation redesign.

## Frozen integration contract

AI 1 owns these additions in `src/lib/types.ts`:

```ts
export type OcrEngine = "google_vision" | "tesseract";
export type OcrResult = { text: string; words: OCRWord[]; engine: OcrEngine };
export type OcrErrorResponse = {
  error: string;       // safe, actionable display message
  errorCode: string;   // stable machine-readable code
  retryable: boolean;
};
```

Import `OCRWord` as a type from the existing parser; do not change that parser. AI 2 imports these types and can preserve the existing `ScanResult` export as an alias to `OcrResult`. Do not add an optional engine merely to accommodate synthetic reset input: the receipt hook already accepts text/words input separately.

`POST /api/ocr` keeps multipart `image` input. Success is `OcrResult` with `engine: "google_vision"`. Every route error uses `OcrErrorResponse` and a non-2xx status. Human wording may vary; the fields and meanings above must not.

Classification precedence:

1. Missing key, 401/403, `BILLING_DISABLED`, `PERMISSION_DENIED`, and authentication/configuration reasons are non-retryable, even if wrapped in an HTTP 5xx response.
2. Invalid input and other deterministic 4xx errors are non-retryable. Missing image is `MISSING_IMAGE` with status 400; missing key is `MISSING_API_KEY` with status 500 and `retryable: false`.
3. Upstream 429, 5xx, network failures/timeouts, and equivalent embedded Google RPC resource-exhausted/unavailable/deadline/internal errors are retryable. Preserve meaningful Google status/reason codes from both HTTP error envelopes and per-image errors in HTTP 200 responses. Use stable fallbacks such as `HTTP_429`, `HTTP_503`, `NETWORK_ERROR`, `TIMEOUT`, or `INTERNAL_ERROR` when no provider code exists.
4. Unknown/malformed responses must fail visibly, never masquerade as successful empty text. A valid successful response with no detected text remains a valid OCR result. The client may classify unstructured proxy errors by HTTP status (429/5xx retryable), but a structured `retryable: false` always wins over status.

Keep existing structured OCR logs; add codes/retryability/attempt or incident fields as needed. Do not log API keys, image payloads, raw OCR text, or unsanitized upstream bodies. No new logging service.

## Ownership and delivery sequence

| Owner | Editable scope | Deliverable |
| --- | --- | --- |
| AI 1 | `src/app/api/ocr/route.ts`, OCR additions to `src/lib/types.ts`, optional `src/lib/ocr-errors.ts` and focused classification checks | Structured server contract, provider classification, upstream timeout, engine metadata |
| AI 2 | `src/components/scan.tsx`, `src/components/scan-split-app.tsx`, optional `src/hooks/use-ocr-health.ts`, `src/lib/ocr-client.ts` and focused client/health checks | Bounded retries, conditional fallback, actual engine metadata, session monitoring and visible warnings |
| Controller | This plan, controller document, prompts, roadmap, owning behavior docs, changelog, final integration | Review both contributions, resolve integration issues, verify complete flow, close R-001 only after evidence |

AI 2 may use the documented type imports before AI 1's code arrives. Do not duplicate or edit AI 1's shared types. Its standalone build can remain blocked on those imports; report this explicitly. Final integrated verification is mandatory. Both AIs must request controller coordination before touching files outside their allocation.

1. Controller publishes this contract and the [controller checklist](r-001-controller-2026-12-13.md).
2. User gives [AI 1's prompt](r-001-ai-1-prompt.md) and [AI 2's prompt](r-001-ai-2-prompt.md) to separate AI sessions. Use isolated branches/workspaces from the controller planning branch; never run simultaneous branch switching in one checkout.
3. Both implement independently, report evidence and commit identifiers. No push or merge to main/master.
4. Controller reviews AI 1 first, integrates it on the feature branch, then reviews/integrates AI 2. Reassign defects to their owner where practical.
5. Controller completes integrated verification and current-behavior docs. Worker completion alone does not establish R-001 completion.

## Verification and completion

Follow [QA Pipeline gate 2](../qa-pipeline.md#gate-2--done) for required commands and manual OCR verification. Focused assert-based checks are appropriate for classification, retry limits, and health transitions; do not install a framework or alter parser tests. Existing npm scripts define available tooling.

Required evidence, owned by the controller after both contributions are integrated:

| Scenario | Expected result |
| --- | --- |
| Cloud success; explicit local success | Correct text/words and actual engine; no unnecessary other engine call |
| 429, 5xx, network failure, timeout then success | Bounded exponential retries; cloud result; no Tesseract |
| Exhausted transient cloud failure | Exactly three cloud attempts, then one local attempt; fallback recorded once |
| 401/403, billing/permission errors, missing key | One cloud attempt, immediate visible error/log, no automatic Tesseract |
| Embedded Google error under HTTP 200 | Same classification rules as HTTP failures |
| Three cloud-preferred scans needing fallback | Warning appears at third, logged as incident, persists in review and subsequent scans |
| Local/manual/reset/navigation between degraded scans | Does not reset the counter/warning; refresh does |
| Cloud success after incident | Counter and warning clear |
| Local failure then cloud success/failure | Existing direction preserved; shared cloud policy applied; no recursion between engines |
| Callback/parser failure after successful OCR | No retry or fallback caused by downstream errors |
| Malformed API response; both engines fail | Visible controlled error; no fake successful result |

Verify warnings on desktop and mobile. Failure injection must be reversible and kept out of production controls. Distinguish mocked provider evidence from real cloud/local OCR runs; report unavailable credentials/network honestly.

Completion means all R-001 acceptance criteria have evidence, integrated gate 2 passes, and behavior docs reflect the delivered flow. Then remove R-001 from the active roadmap, delete these temporary planning/controller/prompt documents, repair links, and record one delivery entry in the changelog. Until then, retain the plan and record remaining work in the controller document.
