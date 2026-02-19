import { AgentEvent, EventType, RuleDefinition, ThreatAlert } from "../types/models.js";
import { config } from "../config/index.js";

const DEFAULT_RULES: RuleDefinition[] = [
  {
    id: "sensitive-file-access",
    name: "Sensitive File Access",
    description: "Detect reads of sensitive config/credential files.",
    enabled: true,
    weight: 25,
  },
  {
    id: "suspicious-package-install",
    name: "Suspicious Package Install",
    description: "Detect package typosquatting and newly published package risk.",
    enabled: true,
    weight: 20,
  },
  {
    id: "dangerous-command-execution",
    name: "Dangerous Command Execution",
    description: "Detect commands associated with compromise or destructive behavior.",
    enabled: true,
    weight: 35,
  },
  {
    id: "prompt-injection-pattern",
    name: "Prompt Injection Pattern",
    description: "Detect prompt-injection and exfiltration-like text in content.",
    enabled: true,
    weight: 30,
  },
  {
    id: "exfiltration-chain-detector",
    name: "Exfiltration Chain Detector",
    description: "Detect sensitive file read followed by outbound network within 3 minutes.",
    enabled: true,
    weight: 45,
  },
];

export class MemoryStore {
  private readonly _events: AgentEvent[] = [];
  private readonly _alerts: ThreatAlert[] = [];
  private readonly _eventsByAgent = new Map<string, AgentEvent[]>();

  readonly rules: RuleDefinition[] = [...DEFAULT_RULES];

  // ── Event accessors ───────────────────────────────────────────────

  get events(): readonly AgentEvent[] {
    return this._events;
  }

  get alerts(): readonly ThreatAlert[] {
    return this._alerts;
  }

  addEvent(event: AgentEvent): void {
    if (this._events.length >= config.store.maxEvents) {
      const evicted = this._events.shift();
      if (evicted) this.removeFromAgentIndex(evicted);
    }

    this._events.push(event);
    this.addToAgentIndex(event);
  }

  addAlert(alert: ThreatAlert): void {
    this._alerts.unshift(alert);
    if (this._alerts.length > config.store.maxAlerts) {
      this._alerts.pop();
    }
  }

  // ── Agent-scoped queries (O(1) via index) ──────────────────────────

  getAgentIds(): string[] {
    return Array.from(this._eventsByAgent.keys());
  }

  getAgentEvents(agentId: string): readonly AgentEvent[] {
    return this._eventsByAgent.get(agentId) ?? [];
  }

  getRecentAgentEvents(agentId: string, limit = 200): AgentEvent[] {
    const events = this._eventsByAgent.get(agentId) ?? [];
    return events.slice(-limit);
  }

  // ── Rule management ──────────────────────────────────────────────

  findRule(id: string): RuleDefinition | undefined {
    return this.rules.find((r) => r.id === id);
  }

  addRule(rule: RuleDefinition): void {
    this.rules.push(rule);
  }

  // ── Aggregation helpers ──────────────────────────────────────────

  countEventsByType(): Record<EventType, number> {
    const counts: Record<EventType, number> = {
      file_read: 0,
      file_write: 0,
      command: 0,
      network: 0,
      package_install: 0,
      secret_access: 0,
    };
    for (const event of this._events) {
      counts[event.type] += 1;
    }
    return counts;
  }

  countAlertsBySeverity(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const alert of this._alerts) {
      counts[alert.severity] = (counts[alert.severity] ?? 0) + 1;
    }
    return counts;
  }

  // ── Private ─────────────────────────────────────────────────────

  private addToAgentIndex(event: AgentEvent): void {
    let bucket = this._eventsByAgent.get(event.agentId);
    if (!bucket) {
      bucket = [];
      this._eventsByAgent.set(event.agentId, bucket);
    }
    bucket.push(event);
  }

  private removeFromAgentIndex(event: AgentEvent): void {
    const bucket = this._eventsByAgent.get(event.agentId);
    if (!bucket) return;
    const idx = bucket.indexOf(event);
    if (idx !== -1) bucket.splice(idx, 1);
    if (bucket.length === 0) this._eventsByAgent.delete(event.agentId);
  }
}

export const memoryStore = new MemoryStore();
