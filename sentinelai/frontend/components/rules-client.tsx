"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { AppShell } from "./app-shell";
import { Button, Card, Input, SectionLabel } from "./ui";
import { api } from "@/lib/api";
import { RuleDefinition, ThreatAlert } from "@/lib/types";
import { cn } from "@/lib/utils";

const SEVERITY_COLORS: Record<string, string> = {
  low:  "bg-low",
  medium: "bg-medium",
  high: "bg-high",
  critical: "bg-critical",
};

function WeightBar({ weight }: { weight: number }) {
  const color =
    weight >= 70 ? "bg-critical" : weight >= 40 ? "bg-high" : weight >= 20 ? "bg-accent" : "bg-low";
  return (
    <div className="h-1 bg-surface w-full overflow-hidden">
      <div
        className={`h-full ${color} transition-all`}
        style={{ width: `${weight}%` }}
      />
    </div>
  );
}

export function RulesClient() {
  const [rules, setRules] = useState<RuleDefinition[]>([]);
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [name, setName] = useState("");
  const [pattern, setPattern] = useState("");
  const [weight, setWeight] = useState(20);
  const [saving, setSaving] = useState<string | null>(null);
  const [regexError, setRegexError] = useState<string | null>(null);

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
      if (payload.type === "alert")
        setAlerts((prev) => [payload.data as ThreatAlert, ...prev]);
    };
    return () => ws.close();
  }, []);

  const criticalCount = useMemo(
    () => alerts.filter((a) => a.severity === "critical").length,
    [alerts],
  );

  const toggleRule = async (rule: RuleDefinition) => {
    setSaving(rule.id);
    await api.updateRule(rule.id, { enabled: !rule.enabled });
    await load();
    setSaving(null);
  };

  const updateWeight = async (rule: RuleDefinition, nextWeight: number) => {
    await api.updateRule(rule.id, { weight: nextWeight });
    await load();
  };

  const addCustom = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !pattern.trim()) return;
    try {
      new RegExp(pattern);
      setRegexError(null);
    } catch {
      setRegexError("Invalid regex pattern");
      return;
    }
    await api.addCustomRule({ name, pattern, weight });
    setName(""); setPattern(""); setWeight(20);
    await load();
  };

  // Separate built-in vs custom rules
  const builtIn = rules.filter((r) => !r.id.startsWith("custom:"));
  const custom   = rules.filter((r) =>  r.id.startsWith("custom:"));
  const enabledCount = rules.filter((r) => r.enabled).length;
  const avgWeight =
    rules.length === 0
      ? 0
      : Math.round(rules.reduce((sum, rule) => sum + rule.weight, 0) / rules.length);

  return (
    <AppShell criticalCount={criticalCount} onSimulate={() => void api.simulateAttack()}>
      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <Card className="p-4">
          <span className="label text-2xs">Enabled Rules</span>
          <p className="display-num mt-1 text-3xl">{enabledCount}/{rules.length}</p>
        </Card>
        <Card className="p-4">
          <span className="label text-2xs">Average Weight</span>
          <p className="display-num mt-1 text-3xl">{avgWeight}</p>
        </Card>
        <Card className="p-4">
          <span className="label text-2xs">Custom Rules</span>
          <p className="display-num mt-1 text-3xl">{custom.length}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">

        {/* ── Rules list ───────────────────────────────────────── */}
        <div>
          <SectionLabel>Detection Rules</SectionLabel>

          <div className="grid gap-2">
            {[...builtIn, ...custom].map((rule) => (
              <Card
                key={rule.id}
                accent={rule.enabled}
                className="p-4"
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      {rule.id.startsWith("custom:") && (
                        <span className="font-sans text-2xs uppercase tracking-widest text-accent border border-accent/30 px-1 py-0.5">
                          CUSTOM
                        </span>
                      )}
                      <span className="font-sans font-600 text-sm text-fg">
                        {rule.name}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-secondary truncate">
                      {rule.description}
                    </p>
                    <p className="font-mono text-2xs text-muted mt-0.5">{rule.id}</p>
                  </div>

                  <button
                    onClick={() => void toggleRule(rule)}
                    disabled={saving === rule.id}
                    className={cn(
                      "shrink-0 h-6 px-3 font-sans font-600 text-2xs uppercase tracking-widest border transition-colors",
                      rule.enabled
                        ? "border-accent text-accent hover:bg-accent hover:text-black"
                        : "border-border text-muted hover:border-border-bright hover:text-secondary",
                    )}
                  >
                    {saving === rule.id ? "…" : rule.enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>

                {/* Weight slider */}
                <WeightBar weight={rule.weight} />
                <div className="flex items-center gap-3 mt-2">
                  <span className="label text-2xs text-muted">WEIGHT</span>
                  <input
                    type="range"
                    min={1}
                    max={100}
                    value={rule.weight}
                    onChange={(e) => void updateWeight(rule, Number(e.target.value))}
                    className="flex-1 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-fg tabular-nums w-6 text-right">
                    {rule.weight}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* ── Add custom rule ──────────────────────────────────── */}
        <div>
          <SectionLabel>Add Custom Rule</SectionLabel>
          <Card accent className="p-4">
            <form className="flex flex-col gap-3" onSubmit={addCustom}>
              <div>
                <label className="label text-2xs block mb-1">Rule Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. AWS Key Exfiltration"
                />
              </div>
              <div>
                <label className="label text-2xs block mb-1">Regex Pattern</label>
                <Input
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  placeholder="e.g. AKIA[0-9A-Z]{16}"
                  className="font-mono"
                />
                {regexError && (
                  <p className="mt-1 font-mono text-2xs text-critical">{regexError}</p>
                )}
              </div>
              <div>
                <label className="label text-2xs block mb-1">
                  Weight — {weight}
                </label>
                <input
                  type="range" min={1} max={100}
                  value={weight}
                  onChange={(e) => setWeight(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>
              <Button type="submit" variant="outline" className="w-full mt-1">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Rule
              </Button>
            </form>
          </Card>

          {/* Custom rules list */}
          {custom.length > 0 && (
            <div className="mt-4">
              <SectionLabel>Custom Rules Active</SectionLabel>
              <div className="space-y-1.5">
                {custom.map((r) => (
                  <div key={r.id} className="flex items-center gap-2 font-mono text-xs text-secondary">
                    <ShieldCheck
                      className={cn("h-3.5 w-3.5 shrink-0", r.enabled ? "text-accent" : "text-muted")}
                    />
                    {r.name}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
