import { DetectionRule } from "../types/models.js";

export const customRegexRule: DetectionRule = {
  id: "custom-regex",
  evaluate: ({ event, rules }) => {
    const raw = JSON.stringify(event.metadata).toLowerCase();

    const userRuleEntries = rules.filter((rule) => rule.id.startsWith("custom:") && rule.enabled);
    const triggers = userRuleEntries
      .map((rule) => {
        const pattern = rule.description.replace("regex:", "").trim();
        try {
          const regex = new RegExp(pattern, "i");
          if (!regex.test(raw)) return null;
          return {
            title: `Custom Regex Rule Match (${rule.name})`,
            description: `Custom pattern matched event metadata: /${pattern}/i`,
            severity: "medium" as const,
            chainEvents: [event.id],
            mitigation: "Review custom policy violation and tighten agent action permissions.",
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return triggers as ReturnType<DetectionRule["evaluate"]>;
  },
};
