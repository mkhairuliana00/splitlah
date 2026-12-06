# Setup & Configuration

## Prerequisites

- Node.js 18+ (LTS recommended)
- npm (comes with Node.js)
- Windows (PowerShell commands shown)

## Local Setup

```powershell
cd C:\Projekt\split
npm install
```

## Environment Variables

Create a `.env.local` file in the project root:

```env
GOOGLE_VISION_API_KEY=your_google_vision_api_key_here
```

| Variable | Required? | Description |
|----------|-----------|-------------|
| `GOOGLE_VISION_API_KEY` | Only for cloud OCR | API key for Google Vision `DOCUMENT_TEXT_DETECTION`. |

> **Note:** The local Tesseract OCR mode works without any API key. You only need `GOOGLE_VISION_API_KEY` if you want to use the higher-accuracy cloud OCR mode.

## Running the App

```powershell
# Development server
npm run dev
# Open http://localhost:3000
```

```powershell
# Production build
npm run build
npm run start
```

## Available Scripts

The available npm scripts are defined in `package.json`. For required lint/build verification and manual QA, use the [QA Pipeline](./qa-pipeline.md).

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Cloud OCR fails | Check that `GOOGLE_VISION_API_KEY` is set in `.env.local` and the key is valid. |
| Tesseract OCR is slow | Normal — it runs a full ML model in the browser. First run also downloads the traineddata. |
| Verification is blocked in PowerShell | See the Windows-native fallback and reporting guidance in the [QA Pipeline](./qa-pipeline.md). |
| OCR returns no items | If OCR returned text, open **Show raw OCR text** below the scan error to inspect or copy it. If the engine returned no text or missed the item names and prices, try a clearer photo. |
