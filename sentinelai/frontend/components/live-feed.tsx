"use client";

import { motion } from "framer-motion";
import { AgentEvent } from "@/lib/types";
import { Card } from "./ui";

function label(type: string) {
  return type.replaceAll("_", " ");
}

export function LiveFeed({ events }: { events: AgentEvent[] }) {
  return (
    <Card className="h-[430px] overflow-hidden">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-400">Live Activity Feed</p>
        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">Realtime</span>
      </div>
      <div className="h-[360px] space-y-2 overflow-y-auto pr-1">
        {events.map((event, idx) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.02, duration: 0.22 }}
            className="rounded-xl border border-border/70 bg-muted/20 p-3"
          >
            <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
              <span>{event.agentId}</span>
              <span>{new Date(event.timestamp).toLocaleTimeString()}</span>
            </div>
            <p className="text-sm font-medium capitalize">{label(event.type)}</p>
            <p className="mt-1 truncate font-mono text-xs text-slate-300">{JSON.stringify(event.metadata)}</p>
          </motion.div>
        ))}
      </div>
    </Card>
  );
}
