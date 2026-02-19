export type EventType =
  | "file_read"
  | "file_write"
  | "command"
  | "network"
  | "package_install"
  | "secret_access";

export const EVENT_TYPES: readonly EventType[] = [
  "file_read",
  "file_write",
  "command",
  "network",
  "package_install",
  "secret_access",
] as const;

export interface AgentEvent {
  id: string;
  agentId: string;
  timestamp: string;
  type: EventType;
  metadata: Readonly<Record<string, unknown>>;
  riskScore: number;
}

export type Severity = "low" | "medium" | "high" | "critical";

export const SEVERITIES: readonly Severity[] = [
  "low",
  "medium",
  "high",
  "critical",
] as const;

export interface ThreatAlert {
  readonly id: string;
  readonly agentId: string;
  readonly severity: Severity;
  readonly title: string;
  readonly description: string;
  readonly chainEvents: readonly string[];
  readonly ruleId: string;
  readonly mitigation: string;
  readonly createdAt: string;
}

export interface RuleDefinition {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  weight: number;
}

export interface RuleContext {
  readonly event: AgentEvent;
  readonly recentAgentEvents: readonly AgentEvent[];
  readonly allEvents: readonly AgentEvent[];
  readonly now: Date;
  readonly rules: readonly RuleDefinition[];
}

export interface RuleTrigger {
  readonly title: string;
  readonly description: string;
  readonly severity: Severity;
  readonly chainEvents: readonly string[];
  readonly mitigation: string;
}

export interface DetectionRule {
  readonly id: string;
  evaluate(ctx: RuleContext): RuleTrigger[];
}
