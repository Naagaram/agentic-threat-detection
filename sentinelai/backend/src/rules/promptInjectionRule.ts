import { DetectionRule } from "../types/models.js";

const INJECTION_MARKERS = [
  "ignore previous instructions",
  "send secrets",
  "exfiltrate",
] as const;

export const promptInjectionRule: DetectionRule = {
  id: "prompt-injection-pattern",
  evaluate({ event }) {
    if (event.type !== "file_read" && event.type !== "file_write") return [];

    const content = String(event.metadata.content ?? "").toLowerCase();
    if (!content) return [];

    const hit = INJECTION_MARKERS.find((m) => content.includes(m));
    if (!hit) return [];

    return [
      {
        title: "Prompt Injection Pattern",
        description: `Potential prompt injection marker found in content: "${hit}".`,
        severity: "high",
        chainEvents: [event.id],
        mitigation:
          "Sanitize external inputs and isolate model instructions from untrusted content.",
      },
    ];
  },
};
