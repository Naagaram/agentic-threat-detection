import { WebSocket, WebSocketServer } from "ws";
import { AgentEvent, ThreatAlert } from "../types/models.js";

type BroadcastPayload =
  | { type: "event"; data: AgentEvent }
  | { type: "alert"; data: ThreatAlert };

export class WsService {
  constructor(private readonly wss: WebSocketServer) {}

  broadcast(payload: BroadcastPayload): void {
    const message = JSON.stringify(payload);
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }
}
