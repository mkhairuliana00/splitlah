# Scan & Split

> Scan restaurant receipts with OCR, split the bill fairly.

**Version:** v1.0.7 (see [VERSION.md](./VERSION.md) for release history)

---

## Why Scan & Split

Splitting a group restaurant bill usually means passing a receipt around, squinting at line items, and manually calculating who owes what share of SST and service charge. **Scan & Split** turns a receipt photo into an interactive, item-by-item split in seconds—ready to share in a group chat.

### Key Product Decisions
- **Dual-engine OCR (Cloud + Local Fallback):** Uses Google Vision with bounded retries and conditional Tesseract.js fallback. Configuration errors are visible; local OCR can be selected explicitly without an API key. See the [OCR policy](./docs/architecture.md#fallback-strategy).
- **Privacy-first, zero-persistence state:** Receipt data stays in browser memory only—no database, no user accounts, and no stored receipt history.
- **Built for Malaysian / SEA receipts:** Recognizes SST (6%), service charge (10%), and rounding adjustments common on local POS receipts.

---

## How It Works

1. **Upload** a receipt photo (or try a built-in sample), or start manually.
2. **Scan** with Cloud OCR (Google Vision) or Local OCR (Tesseract.js).
3. **Review & edit** extracted items, prices, people, and extra charges.
4. **Assign** each item to the person(s) who ordered it.
5. **Share** a clean plain-text breakdown via WhatsApp or copy to clipboard.

---

## Quick Start

```powershell
npm install
npm run dev
# Open http://localhost:3000
```

- **Cloud OCR (optional):** Copy `.env.example` to `.env.local` and add your `GOOGLE_VISION_API_KEY`.
- **Local OCR:** Works out of the box with no API key.
- **Verification:** See the [QA Pipeline](./docs/qa-pipeline.md) for automated checks and required manual flows.

---

## Documentation

| Doc | Contents |
|-----|----------|
| [Architecture](./docs/architecture.md) | Data flow, OCR pipeline, component hierarchy, state ownership |
| [Setup & Configuration](./docs/setup.md) | Local setup, env vars, scripts, troubleshooting |
| [Roadmap](./docs/product/roadmap.md) | Active backlog and upcoming improvements |
| [Development Changelog](./docs/changelog.md) | Completed development and maintenance notes |

---

## Tech Stack

Next.js 16 · React 19 · TypeScript 5 · Tailwind CSS 4 · Google Vision API · Tesseract.js v7

---

## License

MIT — see [LICENSE](./LICENSE).
