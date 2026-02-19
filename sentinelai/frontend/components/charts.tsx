"use client";

import {
  Area, AreaChart,
  CartesianGrid,
  Cell,
  Line, LineChart,
  Pie, PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis, YAxis,
} from "recharts";
import { Card, SectionLabel } from "./ui";

// ── Shared tooltip style ────────────────────────────────────────────────────

const TOOLTIP_STYLE = {
  contentStyle: {
    background: "#0d0d12",
    border: "1px solid #2a2a36",
    borderRadius: 0,
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    color: "#e2e2f0",
  },
  labelStyle: { color: "#6868a0" },
  cursor: { stroke: "#f59e0b", strokeWidth: 1, strokeDasharray: "4 2" },
};

const AXIS_TICK = { fill: "#52526b", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" };
const GRID_STROKE = "#1a1a26";

// ── Threats Over Time ────────────────────────────────────────────────────────

export function ThreatsOverTimeChart({
  data,
}: {
  data: Array<{ label: string; threats: number }>;
}) {
  return (
    <Card className="p-4">
      <SectionLabel>Threats / Hour</SectionLabel>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ left: -16, right: 4, top: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="threatGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="#e11d48" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#e11d48" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 4" stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip {...TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="threats"
              stroke="#e11d48"
              strokeWidth={1.5}
              fill="url(#threatGrad)"
              dot={false}
              activeDot={{ r: 3, fill: "#e11d48", stroke: "none" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

// ── Event Distribution ────────────────────────────────────────────────────────

const PIE_COLORS = ["#f59e0b", "#e11d48", "#ea580c", "#ca8a04", "#0ea5e9", "#6366f1"];

export function EventDistributionChart({ data }: { data: Record<string, number> }) {
  const chartData = Object.entries(data)
    .map(([name, value]) => ({ name: name.replace("_", " "), value }))
    .filter(({ value }) => value > 0);

  return (
    <Card className="p-4">
      <SectionLabel>Event Distribution</SectionLabel>
      <div className="h-48 flex items-center gap-4">
        <ResponsiveContainer width="55%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              outerRadius={72}
              innerRadius={40}
              strokeWidth={0}
            >
              {chartData.map((_, idx) => (
                <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip {...TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>

        {/* Legend */}
        <div className="flex-1 space-y-1.5 overflow-hidden">
          {chartData.map(({ name, value }, idx) => (
            <div key={name} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-1.5 h-1.5 shrink-0"
                  style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }}
                />
                <span className="font-mono text-2xs text-secondary truncate uppercase">
                  {name}
                </span>
              </div>
              <span className="font-mono text-2xs text-fg tabular-nums">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ── Risk Trend ────────────────────────────────────────────────────────────────

export function RiskTrendChart({ data }: { data: Array<{ point: string; risk: number }> }) {
  return (
    <Card className="p-4">
      <SectionLabel>Risk Score Trend</SectionLabel>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ left: -16, right: 4, top: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke={GRID_STROKE} vertical={false} />
            <XAxis dataKey="point" tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              domain={[0, 100]}
            />
            <Tooltip {...TOOLTIP_STYLE} />
            <Line
              type="monotone"
              dataKey="risk"
              stroke="#f59e0b"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3, fill: "#f59e0b", stroke: "none" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
