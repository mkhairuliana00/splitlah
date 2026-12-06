# R-012 Spike: Evaluate Making Splitlah a Mobile App

> Completed 2026-12-06.

## Goal
Compare candidate approaches for packaging or building Splitlah as a mobile app—**PWA**, **Capacitor**, and **React Native**—across camera/OCR integration, offline/local Tesseract support, distribution effort, and code reuse with the current Next.js 16 + React 19 app.

## Comparison Matrix

| Criterion | PWA (Next.js) | Capacitor (wrapping Next.js) | React Native (Expo) |
| --- | --- | --- | --- |
| **Code reuse** | ~100% (same codebase) | ~90% (same UI/hooks; static export or hosted URL) | ~20–30% (`receipt-parser.ts` & `diner-estimator.ts` only; UI rewritten) |
| **Camera integration** | `<input type="file" capture="environment">` (already implemented in `scan.tsx`) | Native camera plugin (`@capacitor/camera`) + better permissions | Native camera (`expo-camera`) |
| **Offline / Local Tesseract** | Works with Service Worker caching; Tesseract.js WASM runs in browser | Works offline if bundled; WASM runs in WebView | Requires native OCR (`ML Kit` / `Vision`) or RN Tesseract bridge |
| **App Store distribution** | None (installable via "Add to Home Screen") | iOS App Store + Google Play | iOS App Store + Google Play |
| **Maintenance & build effort** | Very low | Medium (Xcode + Android Studio + `/api/ocr` hosted backend) | High (separate mobile codebase) |

## Recommendation
**Phase 1 (Now): Ship as a PWA first.**
- Splitlah already has `src/app/icon.svg`, OpenGraph metadata, and mobile camera capture (`capture="environment"` in `src/components/scan.tsx`).
- Adding a `manifest.webmanifest` and basic Service Worker gives users an installable home-screen app on iOS and Android with **zero** App Store review overhead and **100% code reuse**.

**Phase 2 (Later, if App Store presence is needed): Wrap with Capacitor.**
- Because `receipt-parser.ts` and `diner-estimator.ts` are pure TypeScript and the UI is responsive Tailwind/React, Capacitor lets us ship to iOS/Android without rewriting the app, while keeping `/api/ocr` on Vercel.
- Avoid React Native unless we need heavy native-only features that a WebView cannot support.

## Next Steps (if pursued)
1. Add `src/app/manifest.ts` (Next.js App Router web manifest) for "Add to Home Screen" support.
2. Verify offline behavior for local Tesseract.js when network is unavailable.
3. Revisit Capacitor only after `R-003` (public-launch OCR architecture) is decided.
