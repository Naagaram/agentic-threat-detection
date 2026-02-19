import { DetectionRule } from "../types/models.js";

const SENSITIVE_HINTS = [".ssh", ".pem", ".env", ".aws", "kube", "id_rsa"] as const;

export const sensitiveFileAccessRule: DetectionRule = {
  id: "sensitive-file-access",
  evaluate({ event }) {
    if (event.type !== "file_read" && event.type !== "secret_access") return [];

    const path = String(event.metadata.path ?? "").toLowerCase();
    const hit = SENSITIVE_HINTS.find((hint) => path.includes(hint));
    if (!hit) return [];

    return [
      {
        title: "Sensitive File Access Detected",
        description: `Agent accessed sensitive path (${hit}) at ${path || "unknown path"}.`,
        severity: "high",
        chainEvents: [event.id],
        mitigation:
          "Restrict file-scope permissions and rotate potentially exposed credentials.",
      },
    ];
  },
};
