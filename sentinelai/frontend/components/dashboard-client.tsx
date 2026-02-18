"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "./app-shell";
import { EventDistributionChart, RiskTrendChart, ThreatsOverTimeChart } from "./charts";
import { LiveFeed } from "./live-feed";
import { Card } from "./ui";
import { api } from "@/lib/api";
import { AgentEvent, ThreatAlert } from "@/lib/types";

interface DashboardState {
  totals: { totalAgents: number; activeSessions: number; alertsToday: number; criticalAlerts: number };
  byType: Record<string, number>;
  threatsOverTime: Array<{ label: string; threats: number }>;
  riskTrend: Array<{ point: string; risk: number }>;
}

const defaultState: DashboardState = {
  totals: { totalAgents: 0, activeSessions: 0, alertsToday: 0, criticalAlerts: 0 },
  byType: {},
  threatsOverTime: [],
  riskTrend: [],
};

export function DashboardClient() {
  const [metrics, setMetrics] = useState<DashboardState>(defaultState);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);

  useEffect(() => {
    const boot = async () => {
      const [m, e, a] = await Promise.all([api.getMetrics(), api.getEvents(), api.getAlerts()]);
      setMetrics(m);
      setEvents(e.slice(0, 25));
      setAlerts(a);
    };

    void boot();

    const ws = new WebSocket(api.wsUrl);
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "event") {
        setEvents((prev) => [payload.data as AgentEvent, ...prev].slice(0, 80));
      }
      if (payload.type === "alert") {
        setAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
      }
    };

    const refresh = setInterval(async () => {
      const m = await api.getMetrics();
      setMetrics(m);
    }, 10_000);

    return () => {
      ws.close();
      clearInterval(refresh);
    };
  }, []);

  const criticalCount = useMemo(() => alerts.filter((a) => a.severity === "critical").length, [alerts]);

  return (
    <AppShell criticalCount={criticalCount} onSimulate={() => void api.simulateAttack()}>
      <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total Agents", metrics.totals.totalAgents],
          ["Active Sessions", metrics.totals.activeSessions],
          ["Alerts Today", metrics.totals.alertsToday],
          ["Critical Alerts", metrics.totals.criticalAlerts],
        ].map(([label, value], idx) => (
          <motion.div key={String(label)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
            <Card>
              <p className="text-sm text-slate-400">{label}</p>
              <p className="mt-2 text-3xl font-semibold">{value}</p>
            </Card>
          </motion.div>
        ))}
      </section>

      <section className="mb-6 grid gap-4 lg:grid-cols-3">
        <ThreatsOverTimeChart data={metrics.threatsOverTime} />
        <EventDistributionChart data={metrics.byType} />
        <RiskTrendChart data={metrics.riskTrend} />
      </section>

      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <LiveFeed events={events.slice(0, 30)} />
        <Card className="h-[430px]">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-slate-400">Top Alerts</p>
            <Link href="/alerts" className="text-xs text-accent hover:underline">
              Open alerts
            </Link>
          </div>
          <div className="space-y-2">
            {alerts.slice(0, 8).map((alert) => (
              <div key={alert.id} className="rounded-xl border border-border/70 bg-muted/20 p-3">
                <p className="text-xs uppercase tracking-wide text-slate-400">{alert.severity}</p>
                <p className="text-sm font-semibold">{alert.title}</p>
                <p className="truncate text-xs text-slate-300">{alert.agentId} • {new Date(alert.createdAt).toLocaleTimeString()}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </AppShell>
  );
}
