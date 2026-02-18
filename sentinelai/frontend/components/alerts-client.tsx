"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { AppShell } from "./app-shell";
import { SeverityBadge } from "./severity-badge";
import { Button, Card, Input } from "./ui";
import { api } from "@/lib/api";
import { ThreatAlert } from "@/lib/types";

export function AlertsClient() {
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const load = async () => {
      const data = await api.getAlerts();
      setAlerts(data);
    };

    void load();
    const ws = new WebSocket(api.wsUrl);
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "alert") setAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
    };

    return () => ws.close();
  }, []);

  const criticalCount = useMemo(() => alerts.filter((a) => a.severity === "critical").length, [alerts]);

  const filtered = useMemo(() => {
    if (!query) return alerts;
    const q = query.toLowerCase();
    return alerts.filter((a) => `${a.agentId} ${a.title} ${a.description} ${a.ruleId}`.toLowerCase().includes(q));
  }, [alerts, query]);

  return (
    <AppShell criticalCount={criticalCount} onSimulate={() => void api.simulateAttack()}>
      <Card className="mb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search alerts, agents, rules..." className="sm:max-w-md" />
          <Button asChild variant="secondary" size="sm">
            <a href={api.exportAlertsUrl()}>
              <Download className="mr-2 h-4 w-4" />
              Export JSON
            </a>
          </Button>
        </div>
      </Card>

      <Card padded="no" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((alert) => {
                const open = !!expanded[alert.id];
                return (
                  <Fragment key={alert.id}>
                    <tr className="border-t border-border/70">
                      <td className="px-4 py-3"><SeverityBadge severity={alert.severity} /></td>
                      <td className="px-4 py-3 font-mono text-xs">{alert.agentId}</td>
                      <td className="px-4 py-3">{alert.title}</td>
                      <td className="px-4 py-3 text-slate-400">{new Date(alert.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpanded((prev) => ({ ...prev, [alert.id]: !prev[alert.id] }))}
                        >
                          <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
                        </Button>
                      </td>
                    </tr>
                    {open ? (
                      <tr>
                        <td colSpan={5} className="px-4 pb-4">
                          <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                            <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">Description</p>
                            <p className="mb-3 text-sm">{alert.description}</p>
                            <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">Chain Events</p>
                            <p className="mb-3 font-mono text-xs">{alert.chainEvents.join(", ")}</p>
                            <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">Risk Explanation</p>
                            <p className="mb-3 text-sm">Triggered by rule `{alert.ruleId}` with severity {alert.severity}.</p>
                            <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">Recommended Mitigation</p>
                            <p className="text-sm">{alert.mitigation}</p>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
