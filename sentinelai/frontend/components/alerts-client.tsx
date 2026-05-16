"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import { AppShell } from "./app-shell";
import { SeverityBadge, SeverityDot } from "./severity-badge";
import { Button, Card, Input, SectionLabel } from "./ui";
import { api } from "@/lib/api";
import { Severity, ThreatAlert } from "@/lib/types";

const SEVERITIES: Array<Severity | "all"> = ["all", "critical", "high", "medium", "low"];

export function AlertsClient() {
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState<Severity | "all">("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const newIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const load = async () => { setAlerts(await api.getAlerts()); };
    void load();

    const ws = new WebSocket(api.wsUrl);
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "alert") {
        const alert = payload.data as ThreatAlert;
        newIds.current.add(alert.id);
        setAlerts((prev) => [alert, ...prev]);
        setTimeout(() => newIds.current.delete(alert.id), 1500);
      }
    };
    return () => ws.close();
  }, []);

  const criticalCount = useMemo(
    () => alerts.filter((a) => a.severity === "critical").length,
    [alerts],
  );

  const filtered = useMemo(() => {
    const severityFiltered =
      severity === "all" ? alerts : alerts.filter((a) => a.severity === severity);
    if (!query.trim()) return severityFiltered;
    const q = query.toLowerCase();
    return severityFiltered.filter((a) =>
      `${a.agentId} ${a.title} ${a.description} ${a.ruleId}`.toLowerCase().includes(q),
    );
  }, [alerts, query, severity]);

  const counts = useMemo(
    () =>
      alerts.reduce<Record<string, number>>(
        (acc, alert) => {
          acc.all += 1;
          acc[alert.severity] = (acc[alert.severity] ?? 0) + 1;
          return acc;
        },
        { all: 0, critical: 0, high: 0, medium: 0, low: 0 },
      ),
    [alerts],
  );

  const toggle = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <AppShell criticalCount={criticalCount} onSimulate={() => void api.simulateAttack()}>
      {/* Toolbar */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {SEVERITIES.map((item) => (
            <button
              key={item}
              onClick={() => setSeverity(item)}
              className={`border px-3 py-1 font-sans text-2xs font-600 uppercase tracking-widest transition-colors ${
                severity === item
                  ? "border-accent bg-accent text-black"
                  : "border-border bg-surface text-secondary hover:border-border-bright hover:text-fg"
              }`}
            >
              {item} {counts[item] ?? 0}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by agent, rule, description..."
          className="sm:max-w-sm"
        />
        <Button asChild variant="secondary" size="sm" className="shrink-0">
          <a href={api.exportAlertsUrl()}>
            <Download className="mr-1.5 h-3 w-3" />
            Export JSON
          </a>
        </Button>
        <span className="self-center font-mono text-2xs text-muted ml-auto">
          {filtered.length} alert{filtered.length !== 1 ? "s" : ""}
        </span>
        </div>
      </div>

      <Card>
        {/* Column headers */}
        <div className="grid grid-cols-[auto_1fr_1fr_auto_auto] gap-0 border-b border-border bg-surface2 px-4 py-2">
          {["Severity", "Title", "Agent", "Time", ""].map((h) => (
            <span key={h} className="label text-2xs px-2">{h}</span>
          ))}
        </div>

        <div className="divide-y divide-border/50">
          {filtered.map((alert) => {
            const open = !!expanded[alert.id];
            const isNew = newIds.current.has(alert.id);
            return (
              <Fragment key={alert.id}>
                {/* Row */}
                <div
                  className={`grid grid-cols-[auto_1fr_1fr_auto_auto] items-center gap-0 px-4 hover:bg-surface2 cursor-pointer transition-colors ${isNew ? "row-flash" : ""}`}
                  onClick={() => toggle(alert.id)}
                >
                  <div className="px-2 py-3 flex items-center gap-2">
                    <SeverityDot severity={alert.severity} />
                    <SeverityBadge severity={alert.severity} />
                  </div>
                  <div className="px-2 py-3 min-w-0">
                    <p className="font-sans text-xs text-fg truncate">{alert.title}</p>
                    <p className="font-mono text-2xs text-muted truncate">{alert.ruleId}</p>
                  </div>
                  <div className="px-2 py-3 font-mono text-xs text-secondary truncate">
                    {alert.agentId}
                  </div>
                  <div className="px-2 py-3 font-mono text-2xs text-muted tabular-nums whitespace-nowrap">
                    {new Date(alert.createdAt).toLocaleString()}
                  </div>
                  <div className="px-2 py-3">
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-muted transition-transform ${open ? "rotate-180" : ""}`}
                    />
                  </div>
                </div>

                {/* Expanded detail */}
                {open && (
                  <div className="bg-surface2 border-b border-border px-6 py-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="label text-2xs mb-1">Description</p>
                      <p className="font-mono text-xs text-fg/80 leading-relaxed">
                        {alert.description}
                      </p>
                    </div>
                    <div>
                      <p className="label text-2xs mb-1">Recommended Mitigation</p>
                      <p className="font-mono text-xs text-fg/80 leading-relaxed">
                        {alert.mitigation}
                      </p>
                    </div>
                    <div>
                      <p className="label text-2xs mb-1">Chain Events</p>
                      <div className="flex flex-wrap gap-1">
                        {alert.chainEvents.map((id) => (
                          <span
                            key={id}
                            className="font-mono text-2xs text-accent border border-accent/30 bg-accent/5 px-1.5 py-0.5"
                          >
                            {id}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="label text-2xs mb-1">Rule ID</p>
                      <span className="font-mono text-xs text-secondary">{alert.ruleId}</span>
                    </div>
                  </div>
                )}
              </Fragment>
            );
          })}

          {filtered.length === 0 && (
            <div className="px-4 py-12 text-center font-mono text-xs text-muted">
              NO ALERTS MATCH FILTER
            </div>
          )}
        </div>
      </Card>
    </AppShell>
  );
}
