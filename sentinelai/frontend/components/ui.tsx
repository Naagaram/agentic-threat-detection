"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

// ── Card ──────────────────────────────────────────────────────────────────────

export function Card({
  className,
  accent = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { accent?: boolean }) {
  return (
    <div
      className={cn(
        "relative bg-surface border border-border shadow-card",
        accent && "border-l-2 border-l-accent",
        className,
      )}
      {...props}
    />
  );
}

// ── Section label (ruler divider) ─────────────────────────────────────────────

export function SectionLabel({ children, className }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex items-center gap-3 mb-4", className)}>
      <span className="label text-2xs">{children}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

// ── Button ────────────────────────────────────────────────────────────────────

const buttonVariants = cva(
  "inline-flex items-center justify-center font-sans font-600 uppercase tracking-wider text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:opacity-40 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default:   "bg-accent text-black hover:bg-amber-400",
        outline:   "border border-accent text-accent hover:bg-accent hover:text-black",
        ghost:     "text-secondary hover:text-fg hover:bg-surface2",
        secondary: "bg-surface2 border border-border text-fg hover:border-border-bright",
        danger:    "bg-critical text-white hover:bg-rose-600",
        "danger-outline": "border border-critical text-critical hover:bg-critical hover:text-white",
      },
      size: {
        xs: "h-6 px-2 text-2xs",
        sm: "h-7 px-3",
        md: "h-9 px-4",
      },
    },
    defaultVariants: { variant: "default", size: "sm" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

// ── Input ─────────────────────────────────────────────────────────────────────

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-8 w-full bg-surface2 border border-border px-3 text-xs font-mono text-fg",
        "placeholder:text-muted",
        "focus:outline-none focus:border-accent focus:ring-0",
        "transition-colors",
        props.className,
      )}
    />
  );
}

// ── MetricCard ────────────────────────────────────────────────────────────────

export function MetricCard({
  label,
  value,
  sub,
  alert = false,
  className,
}: {
  label: string;
  value: string | number;
  sub?: string;
  alert?: boolean;
  className?: string;
}) {
  return (
    <Card
      accent={alert}
      className={cn("p-4 flex flex-col gap-1", className)}
    >
      <span className="label text-2xs">{label}</span>
      <span
        className={cn(
          "display-num text-3xl leading-none",
          alert ? "text-critical" : "text-fg",
        )}
      >
        {String(value).padStart(2, "0")}
      </span>
      {sub && <span className="text-2xs text-muted font-mono">{sub}</span>}
    </Card>
  );
}

// ── StatusDot ─────────────────────────────────────────────────────────────────

export function StatusDot({ active = true }: { active?: boolean }) {
  return (
    <span
      className={cn(
        "inline-block w-2 h-2",
        active ? "bg-accent amber-pulse" : "bg-muted",
      )}
    />
  );
}
