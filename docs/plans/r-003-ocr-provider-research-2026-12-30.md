# R-003 — Public-launch OCR provider research

**Reviewed:** 2026-12-30  
**Status:** Research and recommendation; no provider change implemented.

## Bottom line

Publishing the app does **not** require publishing a Google key or continuing to bill a personal Google Cloud project. The current `/api/ocr` route already keeps `GOOGLE_VISION_API_KEY` on the server and sends images to Google Vision from there. For an initial public release, the lowest-risk path is to keep that integration, move it to an app-owned production Google Cloud project and credentials, and add effective abuse and spend controls before accepting public traffic.

The API route is not, by itself, a cost-control boundary: anyone who can reach it can submit scans. A server-held key protects the credential from the browser, but does not stop someone from using the app as a proxy to incur charges. This app has no user accounts or database today, so per-user quotas need an identity/rate-limit design or a carefully chosen anonymous abuse-control strategy.

## Current app fit

- `src/app/api/ocr/route.ts` reads `GOOGLE_VISION_API_KEY` from the server environment and calls `DOCUMENT_TEXT_DETECTION`; the key is not part of the browser request.
- The route does one upstream provider request per incoming request. `src/lib/ocr-client.ts` retries transient failures, up to three requests per scan.
- Tesseract.js is already available in the browser as a local OCR engine. However, the current fallback policy can switch to cloud OCR after a local OCR failure. Choosing local OCR therefore does not guarantee that the image stays on the device.
- Images are not stored by the app's documented architecture. A cloud OCR choice still sends the image to the selected provider for processing.

## Options

| Option | Cost and privacy | Fit, benefits, and tradeoffs |
|---|---|---|
| **Google Cloud Vision, app-owned project** | `DOCUMENT_TEXT_DETECTION` is free for the first 1,000 units per month, then USD 1.50 per 1,000 through 5 million units. Online OCR images are processed in memory and not persisted to disk according to Google's data-use documentation. | Smallest change and preserves current word boxes/parser input. Must move billing/credentials out of the owner's personal project, restrict credentials, and enforce app-side usage limits. Google's standard API keys associate requests with a project for billing/quota; they do not authenticate a caller. |
| **Tesseract.js in the browser (already integrated)** | No per-scan OCR API charge; image processing can remain local when the app actually keeps the request on-device. | Avoids provider credentials and per-request cloud OCR fees. Quality, latency, device load, and model download impact have not been benchmarked on this app's Malaysian receipts. Fix or make explicit the current cloud fallback before describing this as private/local-only. |
| **PaddleOCR self-hosted** | No per-image vendor API fee, but compute, hosting, model operations, and inference capacity still cost money. A self-hosted service still receives the image unless inference runs on-device. The project is Apache-2.0 licensed. | Worth a measured prototype if local quality or cloud spend justifies it. It adds a separate inference/runtime deployment and maintenance burden compared with this Next.js app; do not assume it is cheaper until volume and hosting are modeled. |
| **Amazon Textract** | Detect Document Text pricing example: USD 0.0015/page in US West (Oregon), comparable to Vision's standard paid rate. Analyze Expense is USD 0.01/page in that region, with a temporary new-customer free tier. Prices vary by region and can change. | Analyze Expense is purpose-built to return receipt/invoice fields and line items, so it is a candidate if extraction should evolve beyond raw OCR. It is a larger integration and is not automatically a better fit for Malaysian receipt layouts; benchmark its structured output and total downstream parsing work first. |

### Cost sanity check

Using current published list prices and one receipt image per scan, 10,000 Google Vision document-text scans in a month would be approximately **USD 13.50** after the first 1,000 free units, excluding hosting and taxes. The same 10,000 pages at Textract's cited US West rates would be approximately **USD 15** for text detection or **USD 100** for Analyze Expense. These are illustrative estimates, not quotes; confirm the selected region, currency, quotas, and current price before launch.

Cloud budgets need care: Google's alerts-only billing budgets do not automatically cap spending. A budget alert is useful monitoring, not a hard spend ceiling. Combine provider-side quotas where suitable with app-side limits, monitoring, and an operational kill switch; confirm any spend-cap feature is supported for the service and project.

## Recommendation

1. **For the first public version, keep Google Vision behind `/api/ocr`; do not move the key to client code.** Create a production project and billing account owned by the app/team, use a production-only credential with the narrowest applicable API restrictions (or workload identity/application-default credentials if the hosting platform supports them), and rotate/revoke any credential that has ever been exposed.
2. **Do not launch an unrestricted public OCR proxy.** Enforce upload size/type limits, abuse/rate controls, a usage ceiling or circuit breaker, monitoring, and a documented owner for alerts. Per-user quotas require an identity strategy; IP-based controls alone are bypassable and can affect shared networks.
3. **Offer local OCR only with honest behavior.** Make cloud fallback visible/consented or disable it for a true local-only mode. Keep manual entry as a no-upload path.
4. **Defer provider migration pending a representative benchmark.** Compare current Google Vision, current Tesseract.js, and (only if justified) PaddleOCR or Textract on a consented, held-out set of Malaysian receipts. Track item-and-price exact match, total/charge accuracy, bounding-box usability, latency, failure rate, and cost per successful scan. A better text transcription score alone may not improve the bill-splitting result.

This recommendation avoids switching vendors just to solve personal-key ownership, while keeping local inference and specialist receipt extraction open as evidence-driven follow-ups. It is not approval to deploy: the production billing owner, acceptable spend ceiling, public-use abuse controls, and privacy disclosure still need explicit sign-off.

## Before public launch

- Decide who owns and pays for the production cloud project and select a monthly/daily spend ceiling.
- Add and test request validation, rate/abuse limits, usage monitoring, and a fail-closed way to pause cloud OCR at the ceiling.
- Confirm production credentials are server-only and restricted; never use a `NEXT_PUBLIC_` variable for provider credentials.
- Disclose that cloud OCR transmits the selected receipt image to the provider. Link a privacy notice explaining purpose, provider, retention/processing terms, and the local/manual alternatives. Review applicable privacy requirements for the launch market.
- Decide whether local OCR is strictly on-device or can fall back to cloud, and reflect that behavior in the UI.
- Benchmark before replacing Vision or adopting structured receipt extraction. Recheck prices, regional availability, and provider terms at decision time.

## Sources

Official documentation and pricing pages reviewed on 2026-12-30:

- [Google Cloud Vision pricing](https://cloud.google.com/vision/pricing) — per-feature units, free tier, and paid rates.
- [Google Cloud Vision OCR](https://cloud.google.com/vision/docs/ocr) — `TEXT_DETECTION` and dense-document `DOCUMENT_TEXT_DETECTION` response structure.
- [Google Cloud Vision data usage](https://cloud.google.com/vision/docs/data-usage) — online image processing, temporary metadata logging, content use, and data-processing terms.
- [Google Cloud API keys](https://cloud.google.com/docs/authentication/api-keys) — standard API keys identify billing/quota project but do not authenticate a principal.
- [Google Cloud budgets](https://cloud.google.com/billing/docs/how-to/budgets) — alerts-only budgets do not automatically cap usage.
- [Amazon Textract pricing](https://aws.amazon.com/textract/pricing/) — Detect Document Text and Analyze Expense examples and free-tier terms.
- [Amazon Textract Analyze Expense](https://docs.aws.amazon.com/textract/latest/dg/analyzing-document-expense.html) — receipt/invoice extraction API and line-item output.
- [Amazon Textract data protection](https://docs.aws.amazon.com/textract/latest/dg/data-protection.html) — shared responsibility and data protection guidance.
- [PaddleOCR repository](https://github.com/PaddlePaddle/PaddleOCR) — project capabilities and Apache-2.0 license.
- [Tesseract.js repository](https://github.com/naptha/tesseract.js) — JavaScript OCR implementation already used by the app.
