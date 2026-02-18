"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import * as React from "react";

export const cardVariants = cva("rounded-2xl border bg-card/70 shadow-glass glass", {
  variants: {
    padded: {
      yes: "p-5",
      no: "",
    },
  },
  defaultVariants: {
    padded: "yes",
  },
});

export function Card({ className, padded, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>) {
  return <div className={cn(cardVariants({ padded }), className)} {...props} />;
}

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-xl text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-accent text-slate-900 hover:bg-accent/85",
        secondary: "bg-muted text-fg hover:bg-muted/70",
        danger: "bg-critical text-white hover:bg-critical/85",
        ghost: "bg-transparent text-fg hover:bg-muted/60",
      },
      size: {
        sm: "h-8 px-3",
        md: "h-10 px-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-10 w-full rounded-xl border bg-muted/50 px-3 text-sm text-fg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent",
        props.className,
      )}
    />
  );
}
