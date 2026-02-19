"use client";

import { AgentEvent } from "@/lib/types";
import { Card, SectionLabel } from "./ui";

const TYPE_LABEL: Record<string, string> = {
  file_read:       "F_READ",
  file_write:      "F_WRITE",
  command:         "CMD",
  network:         "NET",
  package_install: "PKG",
  secret_access:   "SECRET",
};

const TYPE_COLOR: Record<string, string> = {
  file_read:       "text-blue-400",
  file_write:      "text-purple-400",
  command:         "text-high",
  network:         "text-accent",
  package_install: "text-medium",
  secret_access:   "text-critical",
};

function formatTs(iso: string) {
  const d = new Date(iso);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
}

function metaSummary(event: AgentEvent): string {
  const m = event.metadata;
  if (m.command)     return String(m.command).slice(0, 60);
  if (m.path)        return String(m.path).slice(0, 60);
  if (m.destination) return String(m.destination).slice(0, 60);
  if (m.packageName) return String(m.packageName);
  return JSON.stringify(m).slice(0, 60);
}

export function LiveFeed({ events }: { events: AgentEvent[] }) {
  return (
    <Card className="flex flex-col" style={{ height: 440 }}>
      <div className="p-4 border-b border-border">
        <SectionLabel className="mb-0">Live Activity Feed</SectionLabel>
      </div>

      {/* Terminal log */}
      <div className="flex-1 overflow-y-auto font-mono text-xs leading-5">
        {events.map((event) => (
          <div
            key={event.id}
            className="slide-in flex items-start gap-0 border-b border-border/50 hover:bg-surface2 transition-colors"
          >
            {/* Gutter */}
            <div className="w-16 shrink-0 px-3 py-1.5 text-muted text-right border-r border-border/50 tabular-nums">
              {formatTs(event.timestamp)}
            </div>

            {/* Type tag */}
            <div className="w-16 shrink-0 px-2 py-1.5">
              <span className={`font-600 text-2xs ${TYPE_COLOR[event.type] ?? "text-secondary"}`}>
                {TYPE_LABEL[event.type] ?? event.type.toUpperCase()}
              </span>
            </div>

            {/* Agent */}
            <div className="w-28 shrink-0 px-2 py-1.5 text-secondary truncate">
              {event.agentId.replace("agent-", "")}
            </div>

            {/* Payload */}
            <div className="flex-1 px-2 py-1.5 text-fg/80 truncate">
              {metaSummary(event)}
            </div>

            {/* Risk */}
            <div
              className={`w-10 shrink-0 px-2 py-1.5 text-right tabular-nums ${
                event.riskScore >= 80
                  ? "text-critical"
                  : event.riskScore >= 50
                  ? "text-high"
                  : "text-muted"
              }`}
            >
              {event.riskScore}
            </div>
          </div>
        ))}
      </div>

      {/* Column headers */}
      <div className="flex items-center border-t border-border bg-surface2">
        <div className="w-16 px-3 py-1 text-2xs label text-right border-r border-border/50">TIME</div>
        <div className="w-16 px-2 py-1 text-2xs label">TYPE</div>
        <div className="w-28 px-2 py-1 text-2xs label">AGENT</div>
        <div className="flex-1 px-2 py-1 text-2xs label">PAYLOAD</div>
        <div className="w-10 px-2 py-1 text-2xs label text-right">RISK</div>
      </div>
    </Card>
  );
}
