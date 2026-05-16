"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Activity, Radio, Shield, Siren } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, StatusDot } from "./ui";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/",        label: "Dashboard" },
  { href: "/alerts",  label: "Alerts"    },
  { href: "/agents",  label: "Agents"    },
  { href: "/rules",   label: "Rules"     },
] as const;

function CriticalBanner({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <div className="border-b border-critical/40 bg-critical/10 px-6 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 bg-critical amber-pulse" />
        <Siren className="h-3.5 w-3.5 text-critical" />
        <span className="font-sans font-600 text-xs uppercase tracking-widest text-critical">
          {count} critical alert{count !== 1 ? "s" : ""} active
        </span>
      </div>
      <Link
        href="/alerts"
        className="font-sans text-2xs uppercase tracking-widest text-critical hover:underline"
      >
        View →
      </Link>
    </div>
  );
}

export function AppShell({
  children,
  criticalCount,
  onSimulate,
  connectionState = "connecting",
}: {
  children: ReactNode;
  criticalCount: number;
  onSimulate?: () => void;
  connectionState?: "connected" | "connecting" | "disconnected";
}) {
  const pathname = usePathname();
  const connected = connectionState === "connected";

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="border-b border-border bg-surface sticky top-0 z-40">
        <div className="max-w-screen-xl mx-auto px-6 h-12 flex items-center justify-between gap-6">
          {/* Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <Shield className="h-4 w-4 text-accent" />
            <span className="font-sans font-700 text-base uppercase tracking-[0.2em] text-fg">
              Sentinel<span className="text-accent">//</span>AI
            </span>
          </div>

          {/* Nav */}
          <nav className="flex items-center gap-0 flex-1">
            {NAV.map(({ href, label }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "h-12 px-4 flex items-center",
                    "font-sans font-600 text-xs uppercase tracking-widest",
                    "border-b-2 transition-colors",
                    active
                      ? "border-accent text-fg"
                      : "border-transparent text-secondary hover:text-fg hover:border-border-bright",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:flex items-center gap-1.5 font-mono text-2xs text-muted">
              <StatusDot active={connected} />
              {connected ? "LIVE" : connectionState.toUpperCase()}
            </span>
            <ThemeToggle />
            {onSimulate && (
              <Button
                variant="danger-outline"
                size="xs"
                onClick={onSimulate}
              >
                <Radio className="mr-1.5 h-3.5 w-3.5" />
                Simulate
              </Button>
            )}
          </div>
        </div>

        {/* Critical banner sits below the nav bar */}
        <CriticalBanner count={criticalCount} />
      </header>

      {/* ── Page content ────────────────────────────────────────── */}
      <main className="flex-1 max-w-screen-xl mx-auto w-full px-6 py-6">
        {children}
      </main>

      {/* ── Footer ──────────────────────────────────────────────── */}
      <footer className="border-t border-border px-6 py-3">
        <div className="max-w-screen-xl mx-auto flex items-center justify-between">
          <span className="font-mono text-2xs text-muted uppercase tracking-widest">
            SentinelAI Agentic Threat Detection
          </span>
          <span className="flex items-center gap-1.5 font-mono text-2xs text-muted">
            <Activity className="h-3 w-3" />
            Runtime Monitor
          </span>
        </div>
      </footer>
    </div>
  );
}
