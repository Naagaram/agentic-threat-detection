import { Router } from "express";
import { MemoryStore } from "../store/memoryStore.js";
import { EventService } from "../services/eventService.js";
import { createHealthRouter } from "./health.js";
import { createEventsRouter } from "./events.js";
import { createAlertsRouter } from "./alerts.js";
import { createAgentsRouter } from "./agents.js";
import { createMetricsRouter } from "./metrics.js";
import { createRulesRouter } from "./rules.js";
import { createSimulateRouter } from "./simulate.js";

export function createRootRouter(
  store: MemoryStore,
  eventService: EventService,
): Router {
  const router = Router();

  router.use("/health", createHealthRouter());
  router.use("/events", createEventsRouter(store, eventService));
  router.use("/alerts", createAlertsRouter(store));
  router.use("/agents", createAgentsRouter(store));
  router.use("/metrics", createMetricsRouter(store));
  router.use("/rules", createRulesRouter(store));
  router.use("/simulate-attack", createSimulateRouter(eventService));

  return router;
}
