"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "./app-shell";
import { Card, SectionLabel, StatusDot } from "./ui";
import { api } from "@/lib/api";
import { AgentEvent, ThreatAlert } from "@/lib/types";
import { cn } from "@/lib/utils";

const TYPE_COLOR: Record<string, string> = {
  file_read:       "text-blue-400",
  file_write:      "text-purple-400",
  command:         "text-high",
  network:         "text-accent",
  package_install: "text-medium",
  secret_access:   "text-critical",
};

const TYPE_ABBR: Record<string, string> = {
  file_read:       "R",
  file_write:      "W",
  command:         "CMD",
  network:         "NET",
  package_install: "PKG",
  secret_access:   "SEC",
};

function RiskBar({ score }: { score: number }) {
  const color =
    score >= 80 ? "bg-critical" : score >= 50 ? "bg-high" : score >= 25 ? "bg-medium" : "bg-low";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-surface2 overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className="font-mono text-2xs tabular-nums w-6 text-right text-secondary">
        {score}
      </span>
    </div>
  );
}

function metaSummary(event: AgentEvent): string {
  const m = event.metadata;
  if (m.command)     return String(m.command).slice(0, 72);
  if (m.path)        return String(m.path).slice(0, 72);
  if (m.destination) return String(m.destination).slice(0, 72);
  if (m.packageName) return String(m.packageName);
  return JSON.stringify(m).slice(0, 72);
}

export function AgentsClient() {
  const [agentId, setAgentId] = useState<string>("");
  const [agents, setAgents] = useState<Array<{ agentId: string; riskScore: number; events: number; alerts: number }>>([]);
  const [timeline, setTimeline] = useState<AgentEvent[]>([]);
  const [allAlerts, setAllAlerts] = useState<ThreatAlert[]>([]);

  useEffect(() => {
    const load = async () => {
      const [agentStats, alerts] = await Promise.all([
        api.getAgents(),
        api.getAlerts(),
      ]);
      setAgents(agentStats);
      setAllAlerts(alerts);
      if (!agentId && agentStats[0]) setAgentId(agentStats[0].agentId);
    };
    void load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!agentId) return;

    void api.getAgentTimeline(agentId).then(setTimeline);

    const ws = new WebSocket(api.wsUrl);
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "event" && payload.data.agentId === agentId)
        setTimeline((prev) => [payload.data as AgentEvent, ...prev].slice(0, 300));
      if (payload.type === "alert")
        setAllAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
    };
    return () => ws.close();
  }, [agentId]);

  const criticalCount = useMemo(
    () => allAlerts.filter((a) => a.severity === "critical").length,
    [allAlerts],
  );

  const agentAlerts = useMemo(
    () => allAlerts.filter((a) => a.agentId === agentId),
    [allAlerts, agentId],
  );

  return (
    <AppShell
      criticalCount={criticalCount}
      onSimulate={() => void api.simulateAttack(agentId || undefined)}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-4">
        {/* Agent list */}
        <div className="flex flex-col gap-2">
          <SectionLabel>Agents</SectionLabel>
          {agents.map((agent) => {
            const active = agentId === agent.agentId;
            return (
              <button
                key={agent.agentId}
                onClick={() => setAgentId(agent.agentId)}
                className={cn(
                  "w-full text-left p-3 border transition-colors",
                  active
                    ? "border-accent bg-accent/5"
                    : "border-border bg-surface hover:bg-surface2",
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-sans font-600 text-xs uppercase tracking-wider text-fg">
                    {agent.agentId.replace("agent-", "")}
                  </span>
                  <StatusDot active={active} />
                </div>
                <RiskBar score={agent.riskScore} />
                <div className="flex gap-3 mt-1.5">
                  <span className="font-mono text-2xs text-muted">{agent.events} evts</span>
                  <span className="font-mono text-2xs text-muted">{agent.alerts} alerts</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Timeline */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <SectionLabel>
              Timeline — {agentId || "select an agent"}
            </SectionLabel>
            <span className="font-mono text-2xs text-muted">
              {agentAlerts.length} alerts
            </span>
          </div>

          <Card className="overflow-hidden">
            {/* Header row */}
            <div className="grid grid-cols-[64px_48px_1fr_64px] border-b border-border bg-surface2 px-3 py-1.5">
              {["TIME", "TYPE", "PAYLOAD", "RISK"].map((h) => (
                <span key={h} className="label text-2xs">{h}</span>
              ))}
            </div>

            <div className="divide-y divide-border/40 max-h-[600px] overflow-y-auto">
              {timeline.slice(0, 80).map((event) => (
                <div
                  key={event.id}
                  className="grid grid-cols-[64px_48px_1fr_64px] items-center px-3 py-2 hover:bg-surface2 transition-colors font-mono text-xs"
                >
                  <span className="text-muted text-2xs tabular-nums">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </span>
                  <span className={`text-2xs font-600 ${TYPE_COLOR[event.type] ?? "text-secondary"}`}>
                    {TYPE_ABBR[event.type] ?? event.type}
                  </span>
                  <span className="text-fg/75 truncate pr-2">{metaSummary(event)}</span>
                  <span
                    className={cn(
                      "text-right text-2xs tabular-nums",
                      event.riskScore >= 80
                        ? "text-critical"
                        : event.riskScore >= 50
                        ? "text-high"
                        : "text-muted",
                    )}
                  >
                    {event.riskScore}
                  </span>
                </div>
              ))}
              {timeline.length === 0 && (
                <div className="py-10 text-center font-mono text-xs text-muted">
                  NO EVENTS YET
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
