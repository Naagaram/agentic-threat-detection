import { MemoryStore } from "../store/memoryStore.js";
import { AgentEvent, DetectionRule, ThreatAlert } from "../types/models.js";
import { makeId } from "../utils/id.js";
import { dangerousCommandRule } from "../rules/dangerousCommandRule.js";
import { exfiltrationChainRule } from "../rules/exfiltrationChainRule.js";
import { promptInjectionRule } from "../rules/promptInjectionRule.js";
import { sensitiveFileAccessRule } from "../rules/sensitiveFileAccessRule.js";
import { suspiciousPackageInstallRule } from "../rules/suspiciousPackageInstallRule.js";
import { customRegexRule } from "../rules/customRegexRule.js";

const rules: DetectionRule[] = [
  sensitiveFileAccessRule,
  suspiciousPackageInstallRule,
  dangerousCommandRule,
  promptInjectionRule,
  exfiltrationChainRule,
  customRegexRule,
];

const severityOrder = {
  low: 10,
  medium: 30,
  high: 60,
  critical: 90,
} as const;

export const computeEventRisk = (event: AgentEvent): number => {
  switch (event.type) {
    case "file_read":
      return 20;
    case "file_write":
      return 25;
    case "command":
      return 45;
    case "network":
      return 40;
    case "package_install":
      return 35;
    case "secret_access":
      return 60;
    default:
      return 10;
  }
};

export class DetectionEngine {
  constructor(private readonly store: MemoryStore) {}

  processEvent(event: AgentEvent): ThreatAlert[] {
    const createdAlerts: ThreatAlert[] = [];
    const recentAgentEvents = this.store.getRecentAgentEvents(event.agentId, 300);

    for (const rule of rules) {
      const ruleConfig = this.store.rules.find((r) => r.id === rule.id);
      if (ruleConfig && !ruleConfig.enabled) continue;

      const triggers = rule.evaluate({
        event,
        recentAgentEvents,
        allEvents: this.store.events,
        now: new Date(),
        rules: this.store.rules,
      });

      for (const trigger of triggers) {
        const weight = this.store.rules.find((r) => r.id === rule.id)?.weight ?? 20;
        const escalation = Math.min(100, severityOrder[trigger.severity] + Math.floor(weight / 2));

        const alert: ThreatAlert = {
          id: makeId("alert"),
          agentId: event.agentId,
          severity: trigger.severity,
          title: trigger.title,
          description: trigger.description,
          chainEvents: trigger.chainEvents,
          ruleId: rule.id,
          mitigation: trigger.mitigation,
          createdAt: new Date().toISOString(),
        };

        event.riskScore = Math.max(event.riskScore, escalation);
        this.store.addAlert(alert);
        createdAlerts.push(alert);
      }
    }

    return createdAlerts;
  }
}
