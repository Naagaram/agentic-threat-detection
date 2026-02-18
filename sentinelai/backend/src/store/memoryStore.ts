import { AgentEvent, RuleDefinition, ThreatAlert } from "../types/models.js";

export class MemoryStore {
  events: AgentEvent[] = [];
  alerts: ThreatAlert[] = [];

  rules: RuleDefinition[] = [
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

  customRegexRules: Array<{ id: string; pattern: string; weight: number; enabled: boolean }> = [];

  addEvent(event: AgentEvent): void {
    this.events.push(event);
    if (this.events.length > 5000) this.events.shift();
  }

  addAlert(alert: ThreatAlert): void {
    this.alerts.unshift(alert);
    if (this.alerts.length > 2000) this.alerts.pop();
  }

  getRecentAgentEvents(agentId: string, limit = 200): AgentEvent[] {
    return this.events.filter((e) => e.agentId === agentId).slice(-limit);
  }
}

export const memoryStore = new MemoryStore();
