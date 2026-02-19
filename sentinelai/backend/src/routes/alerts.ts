import { Router } from "express";
import { MemoryStore } from "../store/memoryStore.js";

export function createAlertsRouter(store: MemoryStore): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(store.alerts);
  });

  router.get("/export", (_req, res) => {
    res
      .setHeader("Content-Type", "application/json")
      .setHeader(
        "Content-Disposition",
        "attachment; filename=sentinelai-alerts.json",
      )
      .send(JSON.stringify(store.alerts, null, 2));
  });

  return router;
}
