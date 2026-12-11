"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  createIntegrityTrackerState,
  evaluateSignalObservation,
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
 * - Observes Page Visibility, unexpected media drops, and WebRTC network disconnections.
 */
export function useIntegrityMonitor(options: {
  sessionId: string;
  enabled: boolean;
  localVideoRef: RefObject<HTMLVideoElement | null>;
  cameraEnabled: boolean;
  unexpectedCameraDrop: boolean;
  unexpectedMicDrop: boolean;
  connectionState: WebRtcConnectionState;
  onEventLogged?: (event: IntegrityEventItem) => void;
}) {
  const {
    sessionId,
    enabled,
    localVideoRef,
    cameraEnabled,
    unexpectedCameraDrop,
    unexpectedMicDrop,
    connectionState,
    onEventLogged,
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
  const onEventLoggedRef = useRef(onEventLogged);
  useEffect(() => {
    onEventLoggedRef.current = onEventLogged;
  }, [onEventLogged]);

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

  // Periodic observation loop with persistence & cooldown filtering
  useEffect(() => {
    if (!enabled) return;

    trackerRef.current = createIntegrityTrackerState();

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
            body: JSON.stringify({ eventType, durationSeconds, metadata }),
          }
        );
        if (!res.ok) return;
        const json = (await res.json()) as { event?: IntegrityEventItem };
        if (json.event) {
          onEventLoggedRef.current?.(json.event);
        }
      } catch {
        // Ignore transient network errors when reporting diagnostics
      }
    }

    const timer = window.setInterval(() => {
      const now = Date.now();
      const tracker = trackerRef.current;

      // 1. Page Visibility API check
      const isHidden = document.visibilityState === "hidden";
      const hiddenCheck = evaluateSignalObservation(
        tracker,
        "page_hidden",
        isHidden,
        now
      );
      if (hiddenCheck.shouldEmit) {
        void logEvent("page_hidden", hiddenCheck.durationSeconds, {
          source: "page_visibility_api",
        });
      }

      // 2. Media stream interruptions
      const camCheck = evaluateSignalObservation(
        tracker,
        "camera_interrupted",
        unexpectedCameraDrop,
        now
      );
      if (camCheck.shouldEmit) {
        void logEvent("camera_interrupted", camCheck.durationSeconds, {
          source: "media_devices",
        });
      }

      const micCheck = evaluateSignalObservation(
        tracker,
        "microphone_interrupted",
        unexpectedMicDrop,
        now
      );
      if (micCheck.shouldEmit) {
        void logEvent("microphone_interrupted", micCheck.durationSeconds, {
          source: "media_devices",
        });
      }

      // 3. Network / WebRTC interruption
      const netDown =
        !navigator.onLine ||
        connectionState === "reconnecting" ||
        connectionState === "disconnected";
      const netCheck = evaluateSignalObservation(
        tracker,
        "network_disconnected",
        netDown,
        now
      );
      if (netCheck.shouldEmit) {
        void logEvent("network_disconnected", netCheck.durationSeconds, {
          connectionState,
        });
      }

      // 4. Client-side MediaPipe FaceDetector (face count only)
      const videoEl = localVideoRef.current;
      const detector = detectorRef.current;
      if (
        detector &&
        videoEl &&
        cameraEnabled &&
        !unexpectedCameraDrop &&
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
      window.clearInterval(timer);
    };
  }, [
    cameraEnabled,
    connectionState,
    enabled,
    localVideoRef,
    sessionId,
    unexpectedCameraDrop,
    unexpectedMicDrop,
  ]);

  return { cvStatus, lastObservedFaceCount };
}
