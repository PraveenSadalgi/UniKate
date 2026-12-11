export interface IceServerEntry {
  urls: string[];
  username?: string;
  credential?: string;
}

export interface RtcIceConfigurationPayload {
  iceServers: IceServerEntry[];
  hasTurn: boolean;
}

/**
 * Build WebRTC ICE server configuration from environment variables.
 * Server credentials for TURN are only supplied to verified session participants.
 */
export function buildRtcConfiguration(options: {
  stunUrlsRaw?: string;
  turnUrlsRaw?: string;
  turnUsername?: string;
  turnCredential?: string;
}): RtcIceConfigurationPayload {
  const stunUrls = (options.stunUrlsRaw || "stun:stun.l.google.com:19302")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  const iceServers: IceServerEntry[] = [];
  if (stunUrls.length > 0) {
    iceServers.push({ urls: stunUrls });
  }

  const turnUrls = (options.turnUrlsRaw || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);

  let hasTurn = false;
  if (turnUrls.length > 0) {
    hasTurn = true;
    const turnEntry: IceServerEntry = { urls: turnUrls };
    if (options.turnUsername && options.turnCredential) {
      turnEntry.username = options.turnUsername;
      turnEntry.credential = options.turnCredential;
    }
    iceServers.push(turnEntry);
  }

  return { iceServers, hasTurn };
}
