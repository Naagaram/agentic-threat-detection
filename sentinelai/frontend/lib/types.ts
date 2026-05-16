export type EventType =
  | "file_read"
  | "file_write"
  | "command"
  | "network"
  | "package_install"
  | "secret_access";

export type Severity = "low" | "medium" | "high" | "critical";

export interface AgentEvent {
  id: string;
  agentId: string;
  timestamp: string;
  type: EventType;
  metadata: Record<string, unknown>;
  riskScore: number;
}

export interface ThreatAlert {
  id: string;
  agentId: string;
  severity: Severity;
  title: string;
  description: string;
  chainEvents: string[];
  ruleId: string;
  mitigation: string;
  createdAt: string;
}

export interface RuleDefinition {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  weight: number;
}

export interface AgentPosture {
  agentId: string;
  riskScore: number;
  events: number;
  alerts: number;
  criticalAlerts: number;
  lastSeen: string | null;
}
