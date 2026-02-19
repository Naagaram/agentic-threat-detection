import { Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES: Record<Severity, string> = {
  low:      "text-low      bg-low/10      border-low/30",
  medium:   "text-medium   bg-medium/10   border-medium/30",
  high:     "text-high     bg-high/10     border-high/30",
  critical: "text-critical bg-critical/10 border-critical/30",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-1.5 py-0.5",
        "font-sans font-600 text-2xs uppercase tracking-widest",
        STYLES[severity],
      )}
    >
      {severity}
    </span>
  );
}

// Square indicator dot for tables
export function SeverityDot({ severity }: { severity: Severity }) {
  const COLOR: Record<Severity, string> = {
    low:      "bg-low",
    medium:   "bg-medium",
    high:     "bg-high",
    critical: "bg-critical",
  };
  return <span className={cn("inline-block w-2 h-2 shrink-0", COLOR[severity])} />;
}
