import { DetectionRule } from "../types/models.js";

export const customRegexRule: DetectionRule = {
  id: "custom-regex",
  evaluate({ event, rules }) {
    const raw = JSON.stringify(event.metadata).toLowerCase();
    const customRules = rules.filter(
      (r) => r.id.startsWith("custom:") && r.enabled,
    );

    return customRules.flatMap((rule) => {
      const pattern = rule.description.replace("regex:", "").trim();
      try {
        if (!new RegExp(pattern, "i").test(raw)) return [];
        return [
          {
            title: `Custom Rule Match: ${rule.name}`,
            description: `Pattern /${pattern}/i matched event metadata.`,
            severity: "medium" as const,
            chainEvents: [event.id],
            mitigation:
              "Review custom policy violation and tighten agent action permissions.",
          },
        ];
      } catch {
        return [];
      }
    });
  },
};
