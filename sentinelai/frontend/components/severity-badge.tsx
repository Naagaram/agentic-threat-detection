import { Severity } from "@/lib/types";
import { cn } from "@/lib/utils";

const styles: Record<Severity, string> = {
  low: "text-low border-low/30 bg-low/10",
  medium: "text-medium border-medium/30 bg-medium/10",
  high: "text-high border-high/30 bg-high/10",
  critical: "text-critical border-critical/30 bg-critical/10",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide", styles[severity])}>
      {severity}
    </span>
  );
}
