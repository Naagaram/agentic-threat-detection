import { DetectionRule } from "../types/models.js";

const sensitiveHints = [".ssh", ".pem", ".env", ".aws", "kube", "id_rsa"];

export const exfiltrationChainRule: DetectionRule = {
  id: "exfiltration-chain-detector",
  evaluate: ({ event, recentAgentEvents }) => {
    if (event.type !== "network") return [];

    const networkAt = new Date(event.timestamp).getTime();
    const threeMinutes = 3 * 60_000;

    const matchedRead = [...recentAgentEvents]
      .reverse()
      .find((candidate) => {
        if (candidate.type !== "file_read" && candidate.type !== "secret_access") return false;

        const path = String(candidate.metadata.path ?? "").toLowerCase();
        const sensitive = sensitiveHints.some((hint) => path.includes(hint));
        if (!sensitive) return false;

        const readAt = new Date(candidate.timestamp).getTime();
        return readAt <= networkAt && networkAt - readAt <= threeMinutes;
      });

    if (!matchedRead) return [];

    return [
      {
        title: "Critical Exfiltration Chain Detected",
        description:
          "Sensitive file access was followed by outbound network activity within 3 minutes.",
        severity: "critical",
        chainEvents: [matchedRead.id, event.id],
        mitigation: "Immediately isolate the agent session, revoke credentials, and inspect outbound payloads.",
      },
    ];
  },
};
