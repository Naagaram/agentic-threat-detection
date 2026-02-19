import { Router } from "express";
import { z } from "zod";
import { EventService } from "../services/eventService.js";
import { MemoryStore } from "../store/memoryStore.js";
import { AgentEvent, EVENT_TYPES } from "../types/models.js";
import { makeId } from "../utils/id.js";

const createEventSchema = z.object({
  agentId: z.string().min(2),
  type: z.enum(EVENT_TYPES as [string, ...string[]]),
  metadata: z.record(z.unknown()),
});

export function createEventsRouter(
  store: MemoryStore,
  eventService: EventService,
): Router {
  const router = Router();

  router.get("/", (req, res) => {
    const q = String(req.query.q ?? "").toLowerCase().trim();
    const type = String(req.query.type ?? "").toLowerCase().trim();

    let items = store.events as AgentEvent[];

    if (type) items = items.filter((e) => e.type === type);
    if (q) {
      items = items.filter((e) =>
        `${e.agentId} ${e.type} ${JSON.stringify(e.metadata)}`
          .toLowerCase()
          .includes(q),
      );
    }

    res.json(items.slice(-500).reverse());
  });

  router.post("/", (req, res) => {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const event: AgentEvent = {
      id: makeId("evt"),
      timestamp: new Date().toISOString(),
      riskScore: 0,
      agentId: parsed.data.agentId,
      type: parsed.data.type as AgentEvent["type"],
      metadata: parsed.data.metadata,
    };

    res.status(201).json(eventService.ingest(event));
  });

  return router;
}
