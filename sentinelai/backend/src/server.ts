import cors from "cors";
import express from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { z } from "zod";
import { DetectionEngine, computeEventRisk } from "./engine/detectionEngine.js";
import { memoryStore } from "./store/memoryStore.js";
import { AgentEvent, EventType } from "./types/models.js";
import { generateAttackSequence, generateEvent } from "./seed.js";
import { makeId } from "./utils/id.js";

const app = express();
app.use(cors());
app.use(express.json());

const server = createServer(app);
const wss = new WebSocketServer({ server });
const engine = new DetectionEngine(memoryStore);

const severityRank: Record<string, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const broadcast = (payload: unknown) => {
  const message = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(message);
  }
};

const ingestEvent = (rawEvent: AgentEvent) => {
  const event = { ...rawEvent, riskScore: Math.max(rawEvent.riskScore, computeEventRisk(rawEvent)) };
  memoryStore.addEvent(event);
  const alerts = engine.processEvent(event);

  broadcast({ type: "event", data: event });
  for (const alert of alerts) {
    broadcast({ type: "alert", data: alert });
  }

  return { event, alerts };
};

for (let i = 0; i < 50; i++) ingestEvent(generateEvent());
setInterval(() => ingestEvent(generateEvent()), 4000);

app.get("/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

app.get("/events", (req, res) => {
  const q = String(req.query.q ?? "").toLowerCase();
  const type = String(req.query.type ?? "").toLowerCase();

  const items = memoryStore.events.filter((event) => {
    const byType = type ? event.type === type : true;
    const hay = `${event.agentId} ${event.type} ${JSON.stringify(event.metadata)}`.toLowerCase();
    const byQ = q ? hay.includes(q) : true;
    return byType && byQ;
  });

  res.json(items.slice(-500).reverse());
});

app.get("/alerts", (_req, res) => {
  res.json(memoryStore.alerts);
});

app.get("/alerts/export", (_req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", "attachment; filename=sentinelai-alerts.json");
  res.send(JSON.stringify(memoryStore.alerts, null, 2));
});

app.get("/agents", (_req, res) => {
  const ids = Array.from(new Set(memoryStore.events.map((e) => e.agentId)));

  const stats = ids.map((agentId) => {
    const events = memoryStore.events.filter((e) => e.agentId === agentId);
    const alerts = memoryStore.alerts.filter((a) => a.agentId === agentId);
    const risk = Math.min(
      100,
      Math.max(
        0,
        Math.round(
          events.reduce((acc, e) => acc + e.riskScore, 0) / Math.max(events.length, 1) +
            alerts.reduce((acc, a) => acc + severityRank[a.severity] * 10, 0) / 2,
        ),
      ),
    );

    return {
      agentId,
      events: events.length,
      alerts: alerts.length,
      riskScore: risk,
      active: true,
    };
  });

  res.json(stats);
});

app.get("/agents/:id/timeline", (req, res) => {
  const agentId = req.params.id;
  const events = memoryStore.events.filter((e) => e.agentId === agentId).slice(-300).reverse();
  res.json(events);
});

app.get("/metrics", (_req, res) => {
  const now = Date.now();
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const alertsToday = memoryStore.alerts.filter((a) => new Date(a.createdAt).getTime() >= dayAgo);

  const bySeverity = memoryStore.alerts.reduce<Record<string, number>>((acc, alert) => {
    acc[alert.severity] = (acc[alert.severity] ?? 0) + 1;
    return acc;
  }, {});

  const byType = memoryStore.events.reduce<Record<EventType, number>>(
    (acc, event) => {
      acc[event.type] += 1;
      return acc;
    },
    {
      file_read: 0,
      file_write: 0,
      command: 0,
      network: 0,
      package_install: 0,
      secret_access: 0,
    },
  );

  const perHour = Array.from({ length: 12 }).map((_, idx) => {
    const windowEnd = now - idx * 60 * 60 * 1000;
    const windowStart = windowEnd - 60 * 60 * 1000;
    const count = memoryStore.alerts.filter((a) => {
      const t = new Date(a.createdAt).getTime();
      return t >= windowStart && t < windowEnd;
    }).length;

    return {
      label: `${idx}h`,
      threats: count,
    };
  });

  const riskTrend = Array.from({ length: 20 }).map((_, idx) => {
    const sampleEvents = memoryStore.events.slice(-(idx + 1) * 10, -idx * 10 || undefined);
    const avg =
      sampleEvents.length === 0
        ? 0
        : Math.round(sampleEvents.reduce((acc, e) => acc + e.riskScore, 0) / sampleEvents.length);
    return { point: `${20 - idx}`, risk: avg };
  });

  res.json({
    totals: {
      totalAgents: new Set(memoryStore.events.map((e) => e.agentId)).size,
      activeSessions: new Set(memoryStore.events.map((e) => e.agentId)).size,
      alertsToday: alertsToday.length,
      criticalAlerts: memoryStore.alerts.filter((a) => a.severity === "critical").length,
    },
    bySeverity,
    byType,
    threatsOverTime: perHour.reverse(),
    riskTrend: riskTrend.reverse(),
  });
});

app.get("/rules", (_req, res) => {
  res.json(memoryStore.rules);
});

app.patch("/rules/:id", (req, res) => {
  const id = req.params.id;
  const schema = z.object({
    enabled: z.boolean().optional(),
    weight: z.number().int().min(1).max(100).optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const target = memoryStore.rules.find((r) => r.id === id);
  if (!target) return res.status(404).json({ error: "Rule not found" });

  if (parsed.data.enabled !== undefined) target.enabled = parsed.data.enabled;
  if (parsed.data.weight !== undefined) target.weight = parsed.data.weight;

  res.json(target);
});

app.post("/rules/custom", (req, res) => {
  const schema = z.object({
    name: z.string().min(3),
    pattern: z.string().min(2),
    weight: z.number().int().min(1).max(100).default(20),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const rule = {
    id: `custom:${makeId("rule")}`,
    name: parsed.data.name,
    description: `regex:${parsed.data.pattern}`,
    enabled: true,
    weight: parsed.data.weight,
  };

  memoryStore.rules.push(rule);
  res.status(201).json(rule);
});

app.post("/simulate-attack", (req, res) => {
  const agentId = String(req.body?.agentId ?? "agent-alpha");
  const events = generateAttackSequence(agentId);
  const created = events.map((event) => ingestEvent(event));
  res.json({ ok: true, generated: created.length });
});

app.post("/events", (req, res) => {
  const schema = z.object({
    agentId: z.string().min(2),
    type: z.enum(["file_read", "file_write", "command", "network", "package_install", "secret_access"]),
    metadata: z.record(z.unknown()),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const event: AgentEvent = {
    id: makeId("evt"),
    timestamp: new Date().toISOString(),
    riskScore: 0,
    ...parsed.data,
  };

  const result = ingestEvent(event);
  res.status(201).json(result);
});

const port = Number(process.env.PORT ?? 4000);
server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`SentinelAI backend running on http://localhost:${port}`);
});
