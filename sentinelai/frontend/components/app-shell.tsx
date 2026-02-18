"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, Siren } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";
import { Button, Card } from "./ui";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/alerts", label: "Alerts" },
  { href: "/agents", label: "Agent Timeline" },
  { href: "/rules", label: "Rule Engine" },
];

export function AppShell({
  children,
  criticalCount,
  onSimulate,
}: {
  children: ReactNode;
  criticalCount: number;
  onSimulate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="grid-overlay min-h-screen">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-accent/30 bg-accent/10 p-2">
              <Shield className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">SentinelAI</p>
              <h1 className="text-xl font-semibold">Agentic Threat Detection Platform</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onSimulate ? (
              <Button variant="danger" size="sm" onClick={onSimulate}>
                Simulate Attack
              </Button>
            ) : null}
            <ThemeToggle />
          </div>
        </header>

        {criticalCount > 0 ? (
          <Card className="sticky top-3 z-30 mb-4 border-critical/35 bg-critical/10 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-critical">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-critical opacity-65" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-critical" />
                </span>
                <Siren className="h-4 w-4" />
                <span className="text-sm font-semibold">{criticalCount} active critical alert(s)</span>
              </div>
              <Link href="/alerts" className="text-sm text-critical underline-offset-4 hover:underline">
                View alerts
              </Link>
            </div>
          </Card>
        ) : null}

        <nav className="mb-6 flex flex-wrap gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-xl px-3 py-2 text-sm transition",
                pathname === link.href ? "bg-accent text-slate-900" : "bg-muted/60 text-fg hover:bg-muted",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <main>{children}</main>
      </div>
    </div>
  );
}
