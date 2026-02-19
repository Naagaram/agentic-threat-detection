export const config = {
  port: Number(process.env.PORT ?? 4000),
  store: {
    maxEvents: 5_000,
    maxAlerts: 2_000,
  },
  seed: {
    initialEventCount: 50,
    intervalMs: 4_000,
  },
  rules: {
    defaultWeight: 20,
    exfiltrationWindowMs: 3 * 60_000,
  },
} as const;
