import { DetectionRule } from "../types/models.js";

const SENSITIVE_HINTS = [".ssh", ".pem", ".env", ".aws", "kube", "id_rsa"] as const;

export const exfiltrationChainRule: DetectionRule = {
  id: "exfiltration-chain-detector",
  evaluate({ event, recentAgentEvents }) {
    if (event.type !== "network") return [];

    const networkAt = new Date(event.timestamp).getTime();
    const WINDOW_MS = 3 * 60_000;

    const precedingRead = [...recentAgentEvents].reverse().find((candidate) => {
      if (candidate.type !== "file_read" && candidate.type !== "secret_access") {
        return false;
      }

      const path = String(candidate.metadata.path ?? "").toLowerCase();
      if (!SENSITIVE_HINTS.some((hint) => path.includes(hint))) return false;

      const readAt = new Date(candidate.timestamp).getTime();
      return readAt <= networkAt && networkAt - readAt <= WINDOW_MS;
    });

    if (!precedingRead) return [];

    return [
      {
        title: "Critical Exfiltration Chain Detected",
        description:
          "Sensitive file access was followed by outbound network activity within 3 minutes.",
        severity: "critical",
        chainEvents: [precedingRead.id, event.id],
        mitigation:
          "Immediately isolate the agent session, revoke credentials, and inspect outbound payloads.",
      },
    ];
  },
};
