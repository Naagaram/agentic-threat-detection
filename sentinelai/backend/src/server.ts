import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { config } from "./config/index.js";
import { createRootRouter } from "./routes/index.js";
import { generateEvent } from "./seed.js";
import { EventService } from "./services/eventService.js";
import { WsService } from "./services/wsService.js";
import { memoryStore } from "./store/memoryStore.js";

// ── Bootstrap ────────────────────────────────────────────────────────────────

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });

const wsService = new WsService(wss);
const eventService = new EventService(memoryStore, wsService);

// ── Routes ───────────────────────────────────────────────────────────────────

app.use("/", createRootRouter(memoryStore, eventService));

// ── Error handler ────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  const status = err instanceof SyntaxError ? 400 : 500;
  res.status(status).json({ error: "Internal server error" });
});

// ── Seed ─────────────────────────────────────────────────────────────────────

for (let i = 0; i < config.seed.initialEventCount; i++) {
  eventService.ingest(generateEvent());
}

setInterval(() => eventService.ingest(generateEvent()), config.seed.intervalMs);

// ── Start ────────────────────────────────────────────────────────────────────

httpServer.listen(config.port, () => {
  console.log(`SentinelAI backend → http://localhost:${config.port}`);
});
