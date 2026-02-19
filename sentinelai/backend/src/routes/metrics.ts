import { Router } from "express";
import { MemoryStore } from "../store/memoryStore.js";
import { AgentEvent } from "../types/models.js";

const HOURS_IN_WINDOW = 12;
const RISK_TREND_POINTS = 20;
const MS_PER_HOUR = 60 * 60_000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

function buildThreatsOverTime(
  alerts: MemoryStore["alerts"],
  now: number,
): Array<{ label: string; threats: number }> {
  return Array.from({ length: HOURS_IN_WINDOW }, (_, idx) => {
    const windowEnd = now - idx * MS_PER_HOUR;
    const windowStart = windowEnd - MS_PER_HOUR;
    const threats = alerts.filter((a) => {
      const t = new Date(a.createdAt).getTime();
      return t >= windowStart && t < windowEnd;
    }).length;
    return { label: `${idx}h`, threats };
  }).reverse();
}

function buildRiskTrend(
  events: readonly AgentEvent[],
): Array<{ point: string; risk: number }> {
  return Array.from({ length: RISK_TREND_POINTS }, (_, idx) => {
    const start = -(idx + 1) * 10;
    const end = -idx * 10 || undefined;
    const slice = events.slice(start, end);
    const avg =
      slice.length === 0
        ? 0
        : Math.round(
            slice.reduce((sum, e) => sum + e.riskScore, 0) / slice.length,
          );
    return { point: String(RISK_TREND_POINTS - idx), risk: avg };
  }).reverse();
}

export function createMetricsRouter(store: MemoryStore): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    const now = Date.now();
    const dayAgo = now - MS_PER_DAY;

    const agentIds = new Set(store.events.map((e) => e.agentId));
    const alertsToday = store.alerts.filter(
      (a) => new Date(a.createdAt).getTime() >= dayAgo,
    );

    res.json({
      totals: {
        totalAgents: agentIds.size,
        activeSessions: agentIds.size,
        alertsToday: alertsToday.length,
        criticalAlerts: store.alerts.filter((a) => a.severity === "critical")
          .length,
      },
      bySeverity: store.countAlertsBySeverity(),
      byType: store.countEventsByType(),
      threatsOverTime: buildThreatsOverTime(store.alerts, now),
      riskTrend: buildRiskTrend(store.events),
    });
  });

  return router;
}
