"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "./app-shell";
import { Card } from "./ui";
import { api } from "@/lib/api";
import { AgentEvent, ThreatAlert } from "@/lib/types";

export function AgentsClient() {
  const [agentId, setAgentId] = useState<string>("");
  const [agents, setAgents] = useState<Array<{ agentId: string; riskScore: number }>>([]);
  const [timeline, setTimeline] = useState<AgentEvent[]>([]);
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);

  useEffect(() => {
    const load = async () => {
      const [agentStats, currentAlerts] = await Promise.all([api.getAgents(), api.getAlerts()]);
      setAgents(agentStats.map((a) => ({ agentId: a.agentId, riskScore: a.riskScore })));
      setAlerts(currentAlerts);
      if (!agentId && agentStats[0]) {
        setAgentId(agentStats[0].agentId);
      }
    };
    void load();
    // Bootstrap once; timeline updates are handled by the second effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!agentId) return;
    const loadTimeline = async () => {
      const data = await api.getAgentTimeline(agentId);
      setTimeline(data);
    };

    void loadTimeline();
    const ws = new WebSocket(api.wsUrl);
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "event" && payload.data.agentId === agentId) {
        setTimeline((prev) => [payload.data as AgentEvent, ...prev].slice(0, 300));
      }
      if (payload.type === "alert") {
        setAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
      }
    };
    return () => ws.close();
  }, [agentId]);

  const criticalCount = useMemo(() => alerts.filter((a) => a.severity === "critical").length, [alerts]);

  return (
    <AppShell criticalCount={criticalCount} onSimulate={() => void api.simulateAttack(agentId || undefined)}>
      <Card className="mb-4">
        <div className="flex flex-wrap gap-2">
          {agents.map((agent) => (
            <button
              key={agent.agentId}
              className={`rounded-xl px-3 py-2 text-sm ${
                agentId === agent.agentId ? "bg-accent text-slate-900" : "bg-muted/60 hover:bg-muted"
              }`}
              onClick={() => setAgentId(agent.agentId)}
            >
              {agent.agentId} ({agent.riskScore})
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <p className="mb-5 text-sm text-slate-400">Agent Timeline: {agentId || "Select an agent"}</p>
        <div className="relative space-y-3 pl-6 before:absolute before:left-2 before:top-0 before:h-full before:w-px before:bg-border/70">
          {timeline.slice(0, 60).map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.01, duration: 0.18 }}
              className="relative rounded-xl border border-border/70 bg-muted/25 p-3"
            >
              <span className="absolute -left-[1.15rem] top-4 h-3 w-3 rounded-full bg-accent" />
              <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                <span>{event.type.replaceAll("_", " ")}</span>
                <span>{new Date(event.timestamp).toLocaleString()}</span>
              </div>
              <p className="font-mono text-xs">{JSON.stringify(event.metadata, null, 2)}</p>
            </motion.div>
          ))}
        </div>
      </Card>
    </AppShell>
  );
}
