"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  createIntegrityTrackerState,
  DEFAULT_INTEGRITY_RULES,
  evaluateSignalObservation,
  type IntegrityEnforcementAction,
} from "@/lib/validation/integrity";
import type { IntegrityEventItem } from "@/lib/data/interview-room";
import type { IntegrityEventType } from "@/types/database";
import type { WebRtcConnectionState } from "@/lib/webrtc/use-webrtc-interview";

export type CvMonitorStatus = "idle" | "initializing" | "active" | "browser_only";

const DEFAULT_FACE_MODEL_URL =
  process.env.NEXT_PUBLIC_MEDIAPIPE_FACE_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

/**
 * Responsible client-side integrity monitor ("Flag, not reject"):
 * - Requires active student consent + 'in_progress' status.
 * - Uses MediaPipe FaceDetector for face count only (no biometric identity, emotion, or cheating scores).
 * - Observes Page Visibility / window focus switches immediately (immune to background timer throttling),
 *   unexpected or disabled media states, and WebRTC network disconnections.
 */
export function useIntegrityMonitor(options: {
  sessionId: string;
  enabled: boolean;
  localVideoRef: RefObject<HTMLVideoElement | null>;
  cameraEnabled: boolean;
  micEnabled: boolean;
  unexpectedCameraDrop: boolean;
  unexpectedMicDrop: boolean;
  connectionState: WebRtcConnectionState;
  onEnforcementUpdate?: (update: {
    strikeCount: number;
    action: IntegrityEnforcementAction;
    message: string | null;
  }) => void;
}) {
  const {
    sessionId,
    enabled,
    localVideoRef,
    cameraEnabled,
    micEnabled,
    unexpectedCameraDrop,
    unexpectedMicDrop,
    connectionState,
    onEnforcementUpdate,
  } = options;

  const [runtimeCvStatus, setRuntimeCvStatus] =
    useState<CvMonitorStatus>("initializing");
  const [lastObservedFaceCount, setLastObservedFaceCount] = useState<
    number | null
  >(null);

  const trackerRef = useRef(createIntegrityTrackerState());
  const detectorRef = useRef<{
    detectForVideo: (
      video: HTMLVideoElement,
      timestampMs: number
    ) => { detections: unknown[] };
    close: () => void;
  } | null>(null);
  const onEnforcementUpdateRef = useRef(onEnforcementUpdate);
  useEffect(() => {
    onEnforcementUpdateRef.current = onEnforcementUpdate;
  }, [onEnforcementUpdate]);

  // Latest live flags for timer callbacks without resetting tracker state on mic/cam toggles
  const liveFlagsRef = useRef({
    cameraEnabled,
    micEnabled,
    unexpectedCameraDrop,
    unexpectedMicDrop,
    connectionState,
  });
  useEffect(() => {
    liveFlagsRef.current = {
      cameraEnabled,
      micEnabled,
      unexpectedCameraDrop,
      unexpectedMicDrop,
      connectionState,
    };
  }, [
    cameraEnabled,
    micEnabled,
    unexpectedCameraDrop,
    unexpectedMicDrop,
    connectionState,
  ]);

  // Initialize MediaPipe FaceDetector when monitoring is enabled
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    async function initDetector() {
      setRuntimeCvStatus("initializing");
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(
          "/mediapipe/wasm"
        );
        const detector = await vision.FaceDetector.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: DEFAULT_FACE_MODEL_URL,
          },
          runningMode: "VIDEO",
          minDetectionConfidence: 0.55,
        });

        if (cancelled) {
          detector.close();
          return;
        }
        detectorRef.current = detector;
        setRuntimeCvStatus("active");
      } catch {
        if (!cancelled) {
          // Offline / blocked CDN fallback: browser visibility & stream observers stay active
          setRuntimeCvStatus("browser_only");
        }
      }
    }

    void initDetector();

    return () => {
      cancelled = true;
      if (detectorRef.current) {
        detectorRef.current.close();
        detectorRef.current = null;
      }
    };
  }, [enabled]);

  const cvStatus: CvMonitorStatus = enabled ? runtimeCvStatus : "idle";

  // Periodic + event-driven observation loop with persistence & cooldown filtering
  useEffect(() => {
    if (!enabled) return;

    trackerRef.current = createIntegrityTrackerState();
    let hiddenTimeoutId: number | null = null;

    async function logEvent(
      eventType: IntegrityEventType,
      durationSeconds: number,
      metadata: Record<string, string | number | boolean>
    ) {
      try {
        const res = await fetch(
          `/api/interviews/${sessionId}/integrity-events`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify({ eventType, durationSeconds, metadata }),
          }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          event?: IntegrityEventItem;
          strikeCount?: number;
          enforcementAction?: IntegrityEnforcementAction;
          enforcementMessage?: string | null;
        };
        if (json.enforcementAction && typeof json.strikeCount === "number") {
          onEnforcementUpdateRef.current?.({
            strikeCount: json.strikeCount,
            action: json.enforcementAction,
            message: json.enforcementMessage ?? null,
          });
        }
      } catch {
        // Ignore transient network errors when reporting diagnostics
      }
    }

    function clearHiddenTimeout() {
      if (hiddenTimeoutId !== null) {
        window.clearTimeout(hiddenTimeoutId);
        hiddenTimeoutId = null;
      }
    }

    function checkPageAway(reason: string) {
      const now = Date.now();
      const tracker = trackerRef.current;
      const isAway =
        document.visibilityState === "hidden" || !document.hasFocus();

      if (isAway) {
        const res = evaluateSignalObservation(
          tracker,
          "page_hidden",
          true,
          now
        );
        if (res.shouldEmit) {
          clearHiddenTimeout();
          void logEvent("page_hidden", res.durationSeconds, {
            source: reason,
            visibilityState: document.visibilityState,
          });
        } else if (hiddenTimeoutId === null) {
          hiddenTimeoutId = window.setTimeout(() => {
            hiddenTimeoutId = null;
            if (
              document.visibilityState === "hidden" ||
              !document.hasFocus()
            ) {
              const delayed = evaluateSignalObservation(
                tracker,
                "page_hidden",
                true,
                Date.now()
              );
              if (delayed.shouldEmit) {
                void logEvent("page_hidden", delayed.durationSeconds, {
                  source: reason,
                  visibilityState: document.visibilityState,
                });
              }
            }
          }, DEFAULT_INTEGRITY_RULES.page_hidden.persistenceMs + 50);
        }
      } else {
        clearHiddenTimeout();
        // Evaluate elapsed away duration on return BEFORE clearing activeSinceMs
        // so throttled background tabs still record tab switches accurately.
        if (tracker.page_hidden.activeSinceMs !== null) {
          const onReturn = evaluateSignalObservation(
            tracker,
            "page_hidden",
            true,
            now
          );
          if (onReturn.shouldEmit) {
            void logEvent("page_hidden", onReturn.durationSeconds, {
              source: `${reason}_return`,
            });
          }
        }
        evaluateSignalObservation(tracker, "page_hidden", false, now);
      }
    }

    const handleVisibilityChange = () => checkPageAway("visibility_change");
    const handleWindowBlur = () => checkPageAway("window_blur");
    const handleWindowFocus = () => checkPageAway("window_focus");

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    const timer = window.setInterval(() => {
      const now = Date.now();
      const tracker = trackerRef.current;
      const flags = liveFlagsRef.current;

      // 1. Page Visibility / window focus check
      checkPageAway("interval");

      // 2. Media stream interruptions (unexpected drop or disabled during active session)
      const camInterrupted = flags.unexpectedCameraDrop || !flags.cameraEnabled;
      const camCheck = evaluateSignalObservation(
        tracker,
        "camera_interrupted",
        camInterrupted,
        now
      );
      if (camCheck.shouldEmit) {
        void logEvent("camera_interrupted", camCheck.durationSeconds, {
          source: "media_devices",
          reason: flags.unexpectedCameraDrop ? "track_ended" : "camera_off",
        });
      }

      const micInterrupted = flags.unexpectedMicDrop || !flags.micEnabled;
      const micCheck = evaluateSignalObservation(
        tracker,
        "microphone_interrupted",
        micInterrupted,
        now
      );
      if (micCheck.shouldEmit) {
        void logEvent("microphone_interrupted", micCheck.durationSeconds, {
          source: "media_devices",
          reason: flags.unexpectedMicDrop ? "track_ended" : "microphone_muted",
        });
      }

      // 3. Network / WebRTC interruption
      const netDown =
        !navigator.onLine ||
        flags.connectionState === "reconnecting" ||
        flags.connectionState === "disconnected";
      const netCheck = evaluateSignalObservation(
        tracker,
        "network_disconnected",
        netDown,
        now
      );
      if (netCheck.shouldEmit) {
        void logEvent("network_disconnected", netCheck.durationSeconds, {
          connectionState: flags.connectionState,
        });
      }

      // 4. Client-side MediaPipe FaceDetector (face count only)
      const videoEl = localVideoRef.current;
      const detector = detectorRef.current;
      if (
        detector &&
        videoEl &&
        flags.cameraEnabled &&
        !flags.unexpectedCameraDrop &&
        videoEl.readyState >= 2 &&
        videoEl.videoWidth > 0
      ) {
        try {
          const result = detector.detectForVideo(videoEl, performance.now());
          const count = result.detections.length;
          setLastObservedFaceCount(count);

          const noFaceCheck = evaluateSignalObservation(
            tracker,
            "face_not_visible",
            count === 0,
            now
          );
          if (noFaceCheck.shouldEmit) {
            void logEvent("face_not_visible", noFaceCheck.durationSeconds, {
              detectedFaces: count,
              engine: "mediapipe_face_detector",
            });
          }

          const multiFaceCheck = evaluateSignalObservation(
            tracker,
            "multiple_faces",
            count > 1,
            now
          );
          if (multiFaceCheck.shouldEmit) {
            void logEvent("multiple_faces", multiFaceCheck.durationSeconds, {
              detectedFaces: count,
              engine: "mediapipe_face_detector",
            });
          }
        } catch {
          // Ignore single-frame detection errors
        }
      }
    }, 1000);

    return () => {
      clearHiddenTimeout();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      window.clearInterval(timer);
    };
  }, [enabled, localVideoRef, sessionId]);

  return { cvStatus, lastObservedFaceCount };
}
