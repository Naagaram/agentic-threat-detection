import { Router } from "express";
import { MemoryStore } from "../store/memoryStore.js";
import { AgentEvent, ThreatAlert } from "../types/models.js";

const SEVERITY_WEIGHT: Record<string, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

function computeAgentRisk(
  events: readonly AgentEvent[],
  alerts: readonly ThreatAlert[],
): number {
  const avgEventRisk =
    events.length === 0
      ? 0
      : events.reduce((sum, e) => sum + e.riskScore, 0) / events.length;

  const alertPenalty = alerts.reduce(
    (sum, a) => sum + (SEVERITY_WEIGHT[a.severity] ?? 0) * 10,
    0,
  );

  return Math.min(100, Math.max(0, Math.round(avgEventRisk + alertPenalty / 2)));
}

export function createAgentsRouter(store: MemoryStore): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    const agentIds = store.getAgentIds();

    const stats = agentIds.map((agentId) => {
      const events = store.getAgentEvents(agentId);
      const alerts = store.alerts.filter((a) => a.agentId === agentId);

      return {
        agentId,
        events: events.length,
        alerts: alerts.length,
        riskScore: computeAgentRisk(events, alerts),
        active: true,
      };
    });

    res.json(stats);
  });

  router.get("/:id/timeline", (req, res) => {
    const { id } = req.params;
    const events = store.getAgentEvents(id);
    res.json([...events].slice(-300).reverse());
  });

  return router;
}
