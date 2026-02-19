import { Router } from "express";

export function createHealthRouter(): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json({ ok: true, ts: new Date().toISOString() });
  });

  return router;
}
