"use client";

/**
 * Session OCR health monitoring.
 *
 * The state lives in React memory for the lifetime of the composition root, so
 * it survives navigation, bill resets and repeated scans, and is cleared by a
 * page refresh. No storage is used.
 */

import { useCallback, useEffect, useRef, useState } from "react";

/** Consecutive cloud-preferred fallbacks that trigger the incident warning. */
export const OCR_FALLBACK_ALERT_THRESHOLD = 3;

/** Warning shown to the user while the session is degraded. */
export type OcrHealthWarning = {
  /** `incident` for repeated cloud degradation, `cloud_error` for a deterministic failure. */
  kind: "incident" | "cloud_error";
  title: string;
  message: string;
};

/** Session monitoring state. */
export type OcrHealthState = {
  /** Consecutive cloud-preferred scans that fell back to local OCR. */
  consecutiveFallbacks: number;
  /** Whether the fallback threshold was reached during this session. */
  incidentTriggered: boolean;
  /** Warning to show, or null when the session is healthy. */
  warning: OcrHealthWarning | null;
};

/** Events that change the monitoring state. */
export type OcrHealthEvent =
  /** A cloud-preferred scan exhausted its retries and fell back to local OCR. */
  | { type: "cloud-fallback" }
  /** A cloud OCR call succeeded. */
  | { type: "cloud-success" }
  /** A cloud OCR call failed deterministically. */
  | { type: "cloud-error"; kind: "configuration" | "error"; code: string; message: string };

/** Creates the state of a healthy session. */
export function createOcrHealthState(): OcrHealthState {
  return { consecutiveFallbacks: 0, incidentTriggered: false, warning: null };
}

/**
 * Applies one monitoring event.
 *
 * Local scans, manual entry, navigation and starting a new bill produce no
 * event, so they neither increment nor clear the counter. A cloud success
 * resets the counter and clears the warning.
 */
export function reduceOcrHealth(state: OcrHealthState, event: OcrHealthEvent): OcrHealthState {
  switch (event.type) {
    case "cloud-fallback": {
      const consecutiveFallbacks = state.consecutiveFallbacks + 1;
      if (consecutiveFallbacks < OCR_FALLBACK_ALERT_THRESHOLD || state.incidentTriggered) {
        return { ...state, consecutiveFallbacks };
      }
      return {
        consecutiveFallbacks,
        incidentTriggered: true,
        warning: {
          kind: "incident",
          title: "Cloud OCR keeps failing",
          message:
            `${consecutiveFallbacks} consecutive scans fell back to local OCR because the cloud ` +
            "service could not be reached. Scanning still works, but the server's Google Vision " +
            "setup needs a look.",
        },
      };
    }

    case "cloud-success":
      return createOcrHealthState();

    case "cloud-error":
      return {
        ...state,
        warning: {
          kind: "cloud_error",
          title:
            event.kind === "configuration"
              ? "Cloud OCR is not configured"
              : "Cloud OCR failed",
          message: event.message,
        },
      };

    default:
      return state;
  }
}

/** Logs the incident once, when the fallback threshold is crossed. */
function logOcrIncident(fields: { consecutiveFallbacks: number }) {
  console.error(
    JSON.stringify({
      event: "ocr_incident",
      severity: "incident",
      engine: "google_vision",
      consecutiveFallbacks: fields.consecutiveFallbacks,
      errorCode: "CLOUD_FALLBACK_THRESHOLD",
      message: "Cloud OCR fell back to local OCR on consecutive scans.",
    }),
  );
}

/**
 * Tracks the OCR health of the current session.
 *
 * @returns The current warning plus the callbacks the scan flow reports to.
 */
export function useOcrHealth() {
  const [state, setState] = useState<OcrHealthState>(createOcrHealthState);
  const incidentLoggedRef = useRef(false);

  useEffect(() => {
    if (state.incidentTriggered && !incidentLoggedRef.current) {
      incidentLoggedRef.current = true;
      logOcrIncident({ consecutiveFallbacks: state.consecutiveFallbacks });
    }
    if (!state.incidentTriggered && incidentLoggedRef.current) {
      incidentLoggedRef.current = false;
    }
  }, [state]);

  /** Records a cloud-preferred scan that fell back to local OCR. */
  const recordCloudFallback = useCallback(() => {
    setState((current) => reduceOcrHealth(current, { type: "cloud-fallback" }));
  }, []);

  /** Records a successful cloud OCR call, which clears the monitoring state. */
  const recordCloudSuccess = useCallback(() => {
    setState((current) => reduceOcrHealth(current, { type: "cloud-success" }));
  }, []);

  /** Records a deterministic cloud OCR failure, which is shown immediately. */
  const recordCloudError = useCallback(
    (detail: { kind: "configuration" | "error"; code: string; message: string }) => {
      setState((current) =>
        reduceOcrHealth(current, { type: "cloud-error", ...detail }),
      );
    },
    [],
  );

  return {
    consecutiveFallbacks: state.consecutiveFallbacks,
    incidentTriggered: state.incidentTriggered,
    warning: state.warning,
    recordCloudFallback,
    recordCloudSuccess,
    recordCloudError,
  };
}
