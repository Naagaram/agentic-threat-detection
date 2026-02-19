import { Router } from "express";
import { z } from "zod";
import { MemoryStore } from "../store/memoryStore.js";
import { makeId } from "../utils/id.js";

const patchRuleSchema = z.object({
  enabled: z.boolean().optional(),
  weight: z.number().int().min(1).max(100).optional(),
});

const createCustomRuleSchema = z.object({
  name: z.string().min(3),
  pattern: z.string().min(2),
  weight: z.number().int().min(1).max(100).default(20),
});

export function createRulesRouter(store: MemoryStore): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(store.rules);
  });

  router.patch("/:id", (req, res) => {
    const { id } = req.params;

    const parsed = patchRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const target = store.findRule(id);
    if (!target) {
      res.status(404).json({ error: "Rule not found" });
      return;
    }

    if (parsed.data.enabled !== undefined) target.enabled = parsed.data.enabled;
    if (parsed.data.weight !== undefined) target.weight = parsed.data.weight;

    res.json(target);
  });

  router.post("/custom", (req, res) => {
    const parsed = createCustomRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const rule = {
      id: `custom:${makeId("rule")}`,
      name: parsed.data.name,
      description: `regex:${parsed.data.pattern}`,
      enabled: true,
      weight: parsed.data.weight,
    };

    store.addRule(rule);
    res.status(201).json(rule);
  });

  return router;
}
