"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "./app-shell";
import { Button, Card, Input } from "./ui";
import { api } from "@/lib/api";
import { RuleDefinition, ThreatAlert } from "@/lib/types";

export function RulesClient() {
  const [rules, setRules] = useState<RuleDefinition[]>([]);
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [name, setName] = useState("");
  const [pattern, setPattern] = useState("");
  const [weight, setWeight] = useState(20);

  const load = async () => {
    const [r, a] = await Promise.all([api.getRules(), api.getAlerts()]);
    setRules(r);
    setAlerts(a);
  };

  useEffect(() => {
    void load();
    const ws = new WebSocket(api.wsUrl);
    ws.onmessage = (msg) => {
      const payload = JSON.parse(msg.data);
      if (payload.type === "alert") setAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
    };
    return () => ws.close();
  }, []);

  const criticalCount = useMemo(() => alerts.filter((a) => a.severity === "critical").length, [alerts]);

  const toggleRule = async (rule: RuleDefinition) => {
    await api.updateRule(rule.id, { enabled: !rule.enabled });
    await load();
  };

  const updateWeight = async (rule: RuleDefinition, nextWeight: number) => {
    await api.updateRule(rule.id, { weight: nextWeight });
    await load();
  };

  const addCustom = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !pattern) return;
    await api.addCustomRule({ name, pattern, weight });
    setName("");
    setPattern("");
    setWeight(20);
    await load();
  };

  return (
    <AppShell criticalCount={criticalCount} onSimulate={() => void api.simulateAttack()}>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <p className="mb-4 text-sm text-slate-400">Enabled Rules and Risk Weights</p>
          <div className="space-y-3">
            {rules.map((rule) => (
              <div key={rule.id} className="rounded-xl border border-border/70 bg-muted/25 p-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{rule.name}</p>
                    <p className="text-xs text-slate-400">{rule.description}</p>
                  </div>
                  <Button size="sm" variant={rule.enabled ? "default" : "secondary"} onClick={() => void toggleRule(rule)}>
                    {rule.enabled ? "Enabled" : "Disabled"}
                  </Button>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-slate-400">Weight</label>
                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={rule.weight}
                    onChange={(e) => void updateWeight(rule, Number(e.target.value))}
                    className="w-full"
                  />
                  <span className="w-8 text-right text-xs">{rule.weight}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <p className="mb-4 text-sm text-slate-400">Add Custom Regex Rule</p>
          <form className="space-y-3" onSubmit={addCustom}>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Rule name" />
            <Input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="Regex pattern (e.g. secret|token)" />
            <Input type="number" min={1} max={100} value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
            <Button className="w-full" type="submit">Add Rule</Button>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
