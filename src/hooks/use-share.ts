/**
 * Hook that manages sharing the bill summary via WhatsApp or clipboard.
 */

"use client";

import { useState } from "react";

import { generateShareText, type ShareTextInput } from "@/lib/share-text";

export function useShare() {
  /** Toast message shown after copying text to clipboard. */
  const [copyToast, setCopyToast] = useState("");

  /** Opens WhatsApp with the generated bill text pre-filled. */
  function handleShareWhatsApp(input: ShareTextInput) {
    const text = generateShareText(input);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  /** Copies the generated bill text to clipboard and shows a toast. */
  async function handleCopyText(input: ShareTextInput) {
    const text = generateShareText(input);
    try {
      await navigator.clipboard.writeText(text);
      setCopyToast("Copied to clipboard!");
      setTimeout(() => setCopyToast(""), 2000);
    } catch {
      setCopyToast("Failed to copy.");
      setTimeout(() => setCopyToast(""), 2000);
    }
  }

  return {
    copyToast,
    handleShareWhatsApp,
    handleCopyText,
  };
}
