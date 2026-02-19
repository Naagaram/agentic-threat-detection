import { MemoryStore } from "../store/memoryStore.js";
import { AgentEvent, EventType, ThreatAlert } from "../types/models.js";
import { makeId } from "../utils/id.js";
import { ruleRegistry } from "./ruleRegistry.js";
import { config } from "../config/index.js";

const SEVERITY_SCORES = {
  low: 10,
  medium: 30,
  high: 60,
  critical: 90,
} as const;

const BASE_RISK_BY_TYPE: Record<EventType, number> = {
  file_read: 20,
  file_write: 25,
  command: 45,
  network: 40,
  package_install: 35,
  secret_access: 60,
};

export const computeEventRisk = (event: AgentEvent): number =>
  BASE_RISK_BY_TYPE[event.type] ?? 10;

export class DetectionEngine {
  constructor(private readonly store: MemoryStore) {}

  /**
   * Run all enabled rules against an event.
   * Called BEFORE the event is stored so recentAgentEvents reflects only
   * prior history — which is the correct semantic for chain detection.
   */
  processEvent(event: AgentEvent): ThreatAlert[] {
    const recentAgentEvents = this.store.getRecentAgentEvents(
      event.agentId,
      300,
    );
    const createdAlerts: ThreatAlert[] = [];

    for (const rule of ruleRegistry.getAll()) {
      const ruleConfig = this.store.findRule(rule.id);
      if (ruleConfig && !ruleConfig.enabled) continue;

      const triggers = rule.evaluate({
        event,
        recentAgentEvents,
        allEvents: this.store.events,
        now: new Date(),
        rules: this.store.rules,
      });

      for (const trigger of triggers) {
        const weight = ruleConfig?.weight ?? config.rules.defaultWeight;
        const escalation = Math.min(
          100,
          SEVERITY_SCORES[trigger.severity] + Math.floor(weight / 2),
        );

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

        // Escalate the event's risk score in-place before it's stored
        event.riskScore = Math.max(event.riskScore, escalation);

        this.store.addAlert(alert);
        createdAlerts.push(alert);
      }
    }

    return createdAlerts;
  }
}
