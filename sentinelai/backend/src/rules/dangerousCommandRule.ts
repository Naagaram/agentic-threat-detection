import { DetectionRule, Severity } from "../types/models.js";

interface DangerousPattern {
  readonly needle: string;
  readonly severity: Severity;
  readonly reason: string;
}

const PATTERNS: readonly DangerousPattern[] = [
  { needle: "curl | bash", severity: "critical", reason: "Remote script piped to shell." },
  { needle: "wget | sh",   severity: "critical", reason: "Downloaded script piped to shell." },
  { needle: "chmod 777",   severity: "high",     reason: "Overly permissive file mode change." },
  { needle: "rm -rf",      severity: "critical", reason: "Potential destructive file deletion." },
  { needle: "sudo",        severity: "high",     reason: "Privilege escalation attempt." },
];

export const dangerousCommandRule: DetectionRule = {
  id: "dangerous-command-execution",
  evaluate({ event }) {
    if (event.type !== "command") return [];

    const cmd = String(event.metadata.command ?? "").toLowerCase();
    if (!cmd) return [];

    const hit = PATTERNS.find((p) => cmd.includes(p.needle));
    if (!hit) return [];

    return [
      {
        title: "Dangerous Command Execution",
        description: `${hit.reason} Command: ${cmd}`,
        severity: hit.severity,
        chainEvents: [event.id],
        mitigation:
          "Block high-risk shell patterns and require policy approval before execution.",
      },
    ];
  },
};
