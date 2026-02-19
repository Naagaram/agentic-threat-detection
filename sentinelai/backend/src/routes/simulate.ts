import { Router } from "express";
import { EventService } from "../services/eventService.js";
import { generateAttackSequence } from "../seed.js";

export function createSimulateRouter(eventService: EventService): Router {
  const router = Router();

  router.post("/", (req, res) => {
    const agentId =
      typeof req.body?.agentId === "string" ? req.body.agentId : "agent-alpha";

    const events = generateAttackSequence(agentId);
    const results = events.map((event) => eventService.ingest(event));

    res.json({ ok: true, generated: results.length });
  });

  return router;
}
