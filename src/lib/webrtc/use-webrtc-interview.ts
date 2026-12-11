"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { RtcIceConfigurationPayload } from "@/lib/webrtc/ice-config";

export type WebRtcConnectionState =
  | "idle"
  | "requesting_media"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "ended";

interface SignalingMessage {
  senderId: string;
  type: "ready" | "offer" | "answer" | "ice-candidate" | "hangup";
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
}

export function useWebRtcInterview(options: {
  sessionId: string;
  roomCode: string;
  participantId: string;
  participantRole: "student" | "interviewer";
}) {
  const { sessionId, roomCode, participantId, participantRole } = options;

  const [connectionState, setConnectionState] =
    useState<WebRtcConnectionState>("idle");
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [cameras, setCameras] = useState<MediaDeviceOption[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");
  const [selectedMicId, setSelectedMicId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [unexpectedCameraDrop, setUnexpectedCameraDrop] = useState(false);
  const [unexpectedMicDrop, setUnexpectedMicDrop] = useState(false);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<ReturnType<
    ReturnType<typeof createSupabaseBrowserClient>["channel"]
  > | null>(null);
  const supabaseRef = useRef<ReturnType<
    typeof createSupabaseBrowserClient
  > | null>(null);
  const makingOfferRef = useRef(false);
  const userToggledCamOffRef = useRef(false);
  const userToggledMicOffRef = useRef(false);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const isPolite = participantRole === "student";

  const refreshDeviceList = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    setCameras(
      devices
        .filter((d) => d.kind === "videoinput")
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }))
    );
    setMicrophones(
      devices
        .filter((d) => d.kind === "audioinput")
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Microphone ${idx + 1}`,
        }))
    );
  }, []);

  const sendSignal = useCallback(
    async (payload: Omit<SignalingMessage, "senderId">) => {
      if (!channelRef.current) return;
      await channelRef.current.send({
        type: "broadcast",
        event: "webrtc-signal",
        payload: { ...payload, senderId: participantId },
      });
    },
    [participantId]
  );

  const teardown = useCallback(
    (nextState: WebRtcConnectionState = "ended") => {
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          track.onended = null;
          track.stop();
        }
        localStreamRef.current = null;
      }
      if (remoteStreamRef.current) {
        for (const track of remoteStreamRef.current.getTracks()) {
          track.stop();
        }
        remoteStreamRef.current = null;
      }
      if (pcRef.current) {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
        pcRef.current = null;
      }
      if (channelRef.current && supabaseRef.current) {
        void supabaseRef.current.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      pendingIceRef.current = [];
      setLocalStream(null);
      setRemoteStream(null);
      setConnectionState(nextState);
    },
    []
  );

  const attachTrackListeners = useCallback((stream: MediaStream) => {
    for (const vTrack of stream.getVideoTracks()) {
      vTrack.onended = () => {
        if (!userToggledCamOffRef.current) {
          setUnexpectedCameraDrop(true);
        }
      };
    }
    for (const aTrack of stream.getAudioTracks()) {
      aTrack.onended = () => {
        if (!userToggledMicOffRef.current) {
          setUnexpectedMicDrop(true);
        }
      };
    }
  }, []);

  const createAndSendOffer = useCallback(
    async (iceRestart = false) => {
      const pc = pcRef.current;
      if (!pc || makingOfferRef.current) return;
      try {
        makingOfferRef.current = true;
        const offer = await pc.createOffer({ iceRestart });
        await pc.setLocalDescription(offer);
        if (pc.localDescription) {
          await sendSignal({
            type: "offer",
            sdp: pc.localDescription.toJSON(),
          });
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to create WebRTC offer."
        );
      } finally {
        makingOfferRef.current = false;
      }
    },
    [sendSignal]
  );

  const joinRoom = useCallback(async () => {
    if (pcRef.current) return;
    setErrorMessage("");
    setUnexpectedCameraDrop(false);
    setUnexpectedMicDrop(false);
    setConnectionState("requesting_media");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera and microphone APIs are not available in this browser."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: selectedCameraId
          ? { deviceId: { exact: selectedCameraId } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: selectedMicId
          ? { deviceId: { exact: selectedMicId } }
          : { echoCancellation: true, noiseSuppression: true },
      });

      localStreamRef.current = stream;
      setLocalStream(stream);
      setCameraEnabled(true);
      setMicEnabled(true);
      userToggledCamOffRef.current = false;
      userToggledMicOffRef.current = false;
      attachTrackListeners(stream);

      const vTrack = stream.getVideoTracks()[0];
      const aTrack = stream.getAudioTracks()[0];
      if (vTrack?.getSettings().deviceId) {
        setSelectedCameraId(vTrack.getSettings().deviceId ?? "");
      }
      if (aTrack?.getSettings().deviceId) {
        setSelectedMicId(aTrack.getSettings().deviceId ?? "");
      }
      await refreshDeviceList();

      const iceRes = await fetch(`/api/interviews/${sessionId}/ice-config`);
      const icePayload: RtcIceConfigurationPayload = iceRes.ok
        ? ((await iceRes.json()) as RtcIceConfigurationPayload)
        : {
            iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
            hasTurn: false,
          };

      const pc = new RTCPeerConnection({ iceServers: icePayload.iceServers });
      pcRef.current = pc;

      const rStream = new MediaStream();
      remoteStreamRef.current = rStream;
      setRemoteStream(rStream);

      for (const track of stream.getTracks()) {
        pc.addTrack(track, stream);
      }

      pc.ontrack = (event) => {
        const incoming = event.streams[0];
        if (incoming) {
          for (const t of incoming.getTracks()) {
            if (!rStream.getTracks().some((existing) => existing.id === t.id)) {
              rStream.addTrack(t);
            }
          }
        } else if (
          !rStream.getTracks().some((existing) => existing.id === event.track.id)
        ) {
          rStream.addTrack(event.track);
        }
        // Trigger React update with fresh MediaStream wrapper referencing same tracks
        setRemoteStream(new MediaStream(rStream.getTracks()));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendSignal({
            type: "ice-candidate",
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        switch (pc.connectionState) {
          case "connected":
            setConnectionState("connected");
            break;
          case "connecting":
            setConnectionState("connecting");
            break;
          case "disconnected":
            setConnectionState("reconnecting");
            break;
          case "failed":
            setConnectionState("reconnecting");
            if (participantRole === "interviewer") {
              void createAndSendOffer(true);
            }
            break;
          case "closed":
            setConnectionState("ended");
            break;
        }
      };

      setConnectionState("connecting");
      const supabase = createSupabaseBrowserClient();
      supabaseRef.current = supabase;

      const channel = supabase.channel(`interview-room-${sessionId}-${roomCode}`, {
        config: { broadcast: { self: false } },
      });
      channelRef.current = channel;

      channel.on("broadcast", { event: "webrtc-signal" }, async ({ payload }) => {
        const msg = payload as SignalingMessage;
        if (!msg || msg.senderId === participantId || !pcRef.current) return;
        const activePc = pcRef.current;

        if (msg.type === "ready") {
          if (participantRole === "interviewer") {
            await createAndSendOffer(false);
          }
          return;
        }

        if (msg.type === "hangup") {
          setRemoteStream(null);
          setConnectionState("disconnected");
          return;
        }

        if (msg.type === "offer" && msg.sdp) {
          const offerCollision =
            makingOfferRef.current || activePc.signalingState !== "stable";
          if (offerCollision && !isPolite) {
            return;
          }
          await activePc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          for (const candidate of pendingIceRef.current) {
            await activePc.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingIceRef.current = [];

          const answer = await activePc.createAnswer();
          await activePc.setLocalDescription(answer);
          if (activePc.localDescription) {
            await sendSignal({
              type: "answer",
              sdp: activePc.localDescription.toJSON(),
            });
          }
          return;
        }

        if (msg.type === "answer" && msg.sdp) {
          if (activePc.signalingState !== "stable") {
            await activePc.setRemoteDescription(
              new RTCSessionDescription(msg.sdp)
            );
            for (const candidate of pendingIceRef.current) {
              await activePc.addIceCandidate(new RTCIceCandidate(candidate));
            }
            pendingIceRef.current = [];
          }
          return;
        }

        if (msg.type === "ice-candidate" && msg.candidate) {
          if (activePc.remoteDescription) {
            await activePc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          } else {
            pendingIceRef.current.push(msg.candidate);
          }
        }
      });

      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void sendSignal({ type: "ready" });
        }
      });
    } catch (err) {
      teardown("idle");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to access camera/microphone or connect to interview room."
      );
    }
  }, [
    attachTrackListeners,
    createAndSendOffer,
    isPolite,
    participantId,
    participantRole,
    refreshDeviceList,
    roomCode,
    selectedCameraId,
    selectedMicId,
    sendSignal,
    sessionId,
    teardown,
  ]);

  const leaveRoom = useCallback(async () => {
    await sendSignal({ type: "hangup" });
    teardown("ended");
  }, [sendSignal, teardown]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    userToggledMicOffRef.current = !next;
    for (const track of stream.getAudioTracks()) {
      track.enabled = next;
    }
    setMicEnabled(next);
    if (next) setUnexpectedMicDrop(false);
  }, [micEnabled]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !cameraEnabled;
    userToggledCamOffRef.current = !next;
    for (const track of stream.getVideoTracks()) {
      track.enabled = next;
    }
    setCameraEnabled(next);
    if (next) setUnexpectedCameraDrop(false);
  }, [cameraEnabled]);

  const switchDevice = useCallback(
    async (kind: "videoinput" | "audioinput", deviceId: string) => {
      const stream = localStreamRef.current;
      const pc = pcRef.current;
      if (!stream || !deviceId) return;

      const newMedia = await navigator.mediaDevices.getUserMedia(
        kind === "videoinput"
          ? { video: { deviceId: { exact: deviceId } } }
          : { audio: { deviceId: { exact: deviceId } } }
      );
      const newTrack =
        kind === "videoinput"
          ? newMedia.getVideoTracks()[0]
          : newMedia.getAudioTracks()[0];
      if (!newTrack) return;

      const oldTracks =
        kind === "videoinput"
          ? stream.getVideoTracks()
          : stream.getAudioTracks();
      for (const old of oldTracks) {
        old.onended = null;
        stream.removeTrack(old);
        old.stop();
      }

      newTrack.enabled =
        kind === "videoinput" ? cameraEnabled : micEnabled;
      stream.addTrack(newTrack);
      attachTrackListeners(stream);

      if (pc) {
        const sender = pc
          .getSenders()
          .find((s) => s.track?.kind === newTrack.kind);
        if (sender) {
          await sender.replaceTrack(newTrack);
        }
      }

      if (kind === "videoinput") {
        setSelectedCameraId(deviceId);
        setUnexpectedCameraDrop(false);
      } else {
        setSelectedMicId(deviceId);
        setUnexpectedMicDrop(false);
      }
      setLocalStream(new MediaStream(stream.getTracks()));
    },
    [attachTrackListeners, cameraEnabled, micEnabled]
  );

  const reconnect = useCallback(async () => {
    setConnectionState("reconnecting");
    await sendSignal({ type: "ready" });
    if (participantRole === "interviewer") {
      await createAndSendOffer(true);
    }
  }, [createAndSendOffer, participantRole, sendSignal]);

  useEffect(() => {
    return () => {
      teardown("ended");
    };
  }, [teardown]);

  return {
    connectionState,
    localStream,
    remoteStream,
    micEnabled,
    cameraEnabled,
    cameras,
    microphones,
    selectedCameraId,
    selectedMicId,
    errorMessage,
    unexpectedCameraDrop,
    unexpectedMicDrop,
    joinRoom,
    leaveRoom,
    toggleMic,
    toggleCamera,
    switchDevice,
    reconnect,
  };
}
