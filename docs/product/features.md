# Splitlah — Feature Inventory

> Product management artefact listing all user-facing features, their current status, and related roadmap items.

## 1. Receipt Capture & OCR
| Feature | Description | Status | Roadmap |
| --- | --- | --- | --- |
| **File Upload Scan** | Upload a receipt image from device storage for OCR | Shipped | — |
| **Mobile Camera Capture** | Dedicated **Take Photo** (`capture="environment"`) button on mobile | Shipped | `R-010` |
| **Cloud OCR + Local Fallback** | Google Vision via `/api/ocr`; [bounded retries, conditional fallback and session health alerts](../architecture.md#fallback-strategy) | Shipped | `R-003` |
| **Sample Receipt Onboarding** | One-tap **Try Sample Receipt** auto-loads a realistic receipt | Shipped | `R-010` |
| **Manual Entry Mode** | **Start without receipt** skips scanning and opens blank item entry | Shipped | — |

## 2. Diner Setup
| Feature | Description | Status | Roadmap |
| --- | --- | --- | --- |
| **Diner Count Estimation** | Automatically guesses diner count from receipt items/drinks (`2–12`) | Shipped | `R-013` |
| **Confirm Diner Count** | Accept the estimate or enter a validated custom count before people are created; [count confirmation journey](user-journeys.md#1-first-time-user-try-a-sample-receipt) | Shipped | `R-005` |
| **Manage People** | Add, rename, or remove diners with randomized emoji avatars | Shipped | — |

## 3. Item & Charge Assignment
| Feature | Description | Status | Roadmap |
| --- | --- | --- | --- |
| **Line-Item Parsing** | Extracts item names, quantities, prices, SST, and rounding | Shipped | `R-008` |
| **Inline Item Editing** | Edit item names/prices, add new items, or delete items | Shipped | — |
| **Per-Item Person Assignment** | Assign any item to one or more diners (splits cost equally) | Shipped | — |
| **Extra Charges** | Manage tax, service charge, and rounding adjustments | Shipped | — |
| **Unassigned Indicator & Split Equally** | Highlight unassigned items + one-tap split equally | Shipped | `R-014` |

## 4. Settlement & Sharing
| Feature | Description | Status | Roadmap |
| --- | --- | --- | --- |
| **Per-Person Breakdown** | Shows each diner's subtotal, share of extra charges, and final total | Shipped | — |
| **Copyable Share Summary** | One-tap copy of the formatted bill split for WhatsApp/chat | Shipped | — |
| **Start New Bill Reset** | Clears bill data to start fresh; session OCR health remains until cloud recovery or refresh | Shipped | `R-010` |
| **Sticky Mobile Settlement Bar** | Compact mobile bottom bar with assigned progress + jump to summary | Shipped | `R-014` |
| **Self-Service Tab Claims + QR** | Diners claim their own items and redirect to payer's QR code | Planned | `R-004` |
