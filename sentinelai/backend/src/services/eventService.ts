import { DetectionEngine, computeEventRisk } from "../engine/detectionEngine.js";
import { MemoryStore } from "../store/memoryStore.js";
import { WsService } from "./wsService.js";
import { AgentEvent, ThreatAlert } from "../types/models.js";

export interface IngestResult {
  readonly event: AgentEvent;
  readonly alerts: ThreatAlert[];
}

export class EventService {
  private readonly engine: DetectionEngine;

  constructor(
    private readonly store: MemoryStore,
    private readonly wsService: WsService,
  ) {
    this.engine = new DetectionEngine(store);
  }

  /**
   * Full ingestion pipeline:
   *  1. Compute base risk score
   *  2. Run detection engine (may escalate riskScore, produces alerts)
   *  3. Store event with final riskScore
   *  4. Broadcast over WebSocket
   */
  ingest(rawEvent: AgentEvent): IngestResult {
    const event: AgentEvent = {
      ...rawEvent,
      riskScore: Math.max(rawEvent.riskScore, computeEventRisk(rawEvent)),
    };

    // Engine runs BEFORE store so recentAgentEvents is clean prior history
    const alerts = this.engine.processEvent(event);

    this.store.addEvent(event);

    this.wsService.broadcast({ type: "event", data: event });
    for (const alert of alerts) {
      this.wsService.broadcast({ type: "alert", data: alert });
    }

    return { event, alerts };
  }
}
