# SentinelAI - Agentic Threat Detection Platform

SentinelAI is a real-time runtime security monitor for autonomous AI agents.

## Features

- Real-time agent event ingestion and telemetry over WebSocket
- Pluggable rule engine with production-friendly modular design
- Built-in threat detections:
  - Sensitive file access (`.ssh`, `.pem`, `.env`, `.aws`, `kube`, `id_rsa`)
  - Suspicious package install (typo similarity + newly published package mock)
  - Dangerous commands (`curl | bash`, `wget | sh`, `chmod 777`, `rm -rf`, `sudo`)
  - Prompt injection patterns (`ignore previous instructions`, `send secrets`, `exfiltrate`)
  - Exfiltration chain detection (sensitive read -> network call within 3 minutes)
- Security dashboard (SIEM-style), alerts table, agent timeline, rules management
- Simulate Attack button for instant CRITICAL-chain demo
- Search/filter events, export alerts JSON, risk scoring, dark/light mode

## Stack

- Frontend: Next.js 14, TypeScript, Tailwind CSS, Framer Motion, Recharts
- Backend: Node.js, Express, WebSocket, in-memory store, modular rule engine

## Structure

- `/Users/saisrinaagaramkonakalla/github/agentic-threat-detection/sentinelai/backend`
- `/Users/saisrinaagaramkonakalla/github/agentic-threat-detection/sentinelai/frontend`

## Run locally

1. Backend

```bash
cd /Users/saisrinaagaramkonakalla/github/agentic-threat-detection/sentinelai/backend
npm install
npm run dev
```

2. Frontend

```bash
cd /Users/saisrinaagaramkonakalla/github/agentic-threat-detection/sentinelai/frontend
npm install
npm run dev
```

3. Open

- [http://localhost:3000](http://localhost:3000)

## Environment (optional)

Frontend defaults:

- `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`
- `NEXT_PUBLIC_WS_URL=ws://localhost:4000`

Backend defaults:

- `PORT=4000`

## API Overview

- `GET /metrics`
- `GET /events?q=&type=`
- `GET /alerts`
- `GET /alerts/export`
- `GET /agents`
- `GET /agents/:id/timeline`
- `GET /rules`
- `PATCH /rules/:id`
- `POST /rules/custom`
- `POST /events`
- `POST /simulate-attack`
