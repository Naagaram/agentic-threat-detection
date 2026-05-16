import { AgentEvent, AgentPosture, RuleDefinition, ThreatAlert } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
const WS_BASE = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4000";

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  getMetrics: () => json<{
    totals: { totalAgents: number; activeSessions: number; alertsToday: number; criticalAlerts: number };
    bySeverity: Record<string, number>;
    byType: Record<string, number>;
    threatsOverTime: Array<{ label: string; threats: number }>;
    riskTrend: Array<{ point: string; risk: number }>;
    agentPosture: AgentPosture[];
  }>("/metrics"),
  getEvents: (params?: { q?: string; type?: string }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.type) query.set("type", params.type);
    return json<AgentEvent[]>(`/events${query.toString() ? `?${query.toString()}` : ""}`);
  },
  getAlerts: () => json<ThreatAlert[]>("/alerts"),
  getAgents: () =>
    json<Array<{ agentId: string; events: number; alerts: number; riskScore: number; active: boolean }>>("/agents"),
  getAgentTimeline: (agentId: string) => json<AgentEvent[]>(`/agents/${agentId}/timeline`),
  getRules: () => json<RuleDefinition[]>("/rules"),
  updateRule: (id: string, body: Partial<Pick<RuleDefinition, "enabled" | "weight">>) =>
    json<RuleDefinition>(`/rules/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  addCustomRule: (payload: { name: string; pattern: string; weight: number }) =>
    json<RuleDefinition>("/rules/custom", { method: "POST", body: JSON.stringify(payload) }),
  simulateAttack: (agentId?: string) => json<{ ok: boolean; generated: number }>("/simulate-attack", { method: "POST", body: JSON.stringify({ agentId }) }),
  exportAlertsUrl: () => `${API_BASE}/alerts/export`,
  wsUrl: WS_BASE,
};
