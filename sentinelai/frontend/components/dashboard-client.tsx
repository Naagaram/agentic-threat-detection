"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "./app-shell";
import { EventDistributionChart, RiskTrendChart, ThreatsOverTimeChart } from "./charts";
import { LiveFeed } from "./live-feed";
import { SeverityBadge } from "./severity-badge";
import { Card, MetricCard, SectionLabel } from "./ui";
import { api } from "@/lib/api";
import { AgentEvent, AgentPosture, ThreatAlert } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Metrics {
  totals: { totalAgents: number; activeSessions: number; alertsToday: number; criticalAlerts: number };
  byType: Record<string, number>;
  threatsOverTime: Array<{ label: string; threats: number }>;
  riskTrend: Array<{ point: string; risk: number }>;
  agentPosture: AgentPosture[];
}

const DEFAULT_METRICS: Metrics = {
  totals: { totalAgents: 0, activeSessions: 0, alertsToday: 0, criticalAlerts: 0 },
  byType: {},
  threatsOverTime: [],
  riskTrend: [],
  agentPosture: [],
};

function RiskMeter({ value }: { value: number }) {
  const tone =
    value >= 80 ? "bg-critical" : value >= 55 ? "bg-high" : value >= 30 ? "bg-medium" : "bg-low";

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 bg-surface2">
        <div className={cn("h-full transition-all", tone)} style={{ width: `${value}%` }} />
      </div>
      <span className="w-8 text-right font-mono text-2xs tabular-nums text-secondary">{value}</span>
    </div>
  );
}

export function DashboardClient() {
  const [metrics, setMetrics] = useState<Metrics>(DEFAULT_METRICS);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [connectionState, setConnectionState] = useState<"connected" | "connecting" | "disconnected">("connecting");

  useEffect(() => {
    const boot = async () => {
      const [m, e, a] = await Promise.all([
        api.getMetrics(),
        api.getEvents(),
        api.getAlerts(),
      ]);
      setMetrics(m);
      setEvents(e.slice(0, 80));
      setAlerts(a);
    };
    void boot();

    const ws = new WebSocket(api.wsUrl);
    ws.onopen = () => setConnectionState("connected");
    ws.onclose = () => setConnectionState("disconnected");
    ws.onerror = () => setConnectionState("disconnected");
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "event")
        setEvents((prev) => [payload.data as AgentEvent, ...prev].slice(0, 80));
      if (payload.type === "alert")
        setAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
    };

    const refresh = setInterval(async () => {
      setMetrics(await api.getMetrics());
    }, 10_000);

    return () => { ws.close(); clearInterval(refresh); };
  }, []);

  const criticalCount = useMemo(
    () => alerts.filter((a) => a.severity === "critical").length,
    [alerts],
  );

  const { totals } = metrics;

  return (
    <AppShell
      criticalCount={criticalCount}
      connectionState={connectionState}
      onSimulate={() => {
        void api.simulateAttack().then(async () => {
          setMetrics(await api.getMetrics());
        });
      }}
    >
      {/* ── Metrics row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <MetricCard label="Total Agents"    value={totals.totalAgents}    sub="registered" />
        <MetricCard label="Active Sessions" value={totals.activeSessions} sub="right now" />
        <MetricCard label="Alerts Today"    value={totals.alertsToday}    sub="last 24 h" />
        <MetricCard
          label="Critical"
          value={totals.criticalAlerts}
          sub="need attention"
          alert={totals.criticalAlerts > 0}
        />
      </div>

      {/* ── Charts row ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-6">
        <ThreatsOverTimeChart data={metrics.threatsOverTime} />
        <EventDistributionChart data={metrics.byType} />
        <RiskTrendChart data={metrics.riskTrend} />
      </div>

      {/* ── Bottom row ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_0.9fr_0.9fr] gap-3">
        <LiveFeed events={events.slice(0, 40)} />

        <Card style={{ height: 440 }} className="flex flex-col">
          <div className="p-4 border-b border-border">
            <SectionLabel className="mb-0">Agent Posture</SectionLabel>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border/50">
            {metrics.agentPosture.map((agent) => (
              <Link
                key={agent.agentId}
                href="/agents"
                className="block px-4 py-3 transition-colors hover:bg-surface2"
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="font-sans text-xs font-600 uppercase tracking-widest text-fg">
                    {agent.agentId}
                  </span>
                  <span
                    className={cn(
                      "font-mono text-2xs tabular-nums",
                      agent.criticalAlerts > 0 ? "text-critical" : "text-muted",
                    )}
                  >
                    {agent.criticalAlerts} critical
                  </span>
                </div>
                <RiskMeter value={agent.riskScore} />
                <div className="mt-2 flex justify-between font-mono text-2xs text-muted">
                  <span>{agent.events} events</span>
                  <span>{agent.alerts} alerts</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* Top alerts */}
        <Card style={{ height: 440 }} className="flex flex-col">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <SectionLabel className="mb-0">Top Alerts</SectionLabel>
            <Link
              href="/alerts"
              className="font-sans text-2xs uppercase tracking-widest text-accent hover:underline"
            >
              All →
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border/50">
            {alerts.slice(0, 12).map((alert) => (
              <div key={alert.id} className="px-4 py-2.5 hover:bg-surface2 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <SeverityBadge severity={alert.severity} />
                  <span className="font-mono text-2xs text-muted tabular-nums">
                    {new Date(alert.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className="font-sans text-xs text-fg leading-tight">{alert.title}</p>
                <p className="font-mono text-2xs text-secondary truncate mt-0.5">
                  {alert.agentId}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
