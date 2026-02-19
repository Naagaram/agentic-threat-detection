import { DetectionRule } from "../types/models.js";

const POPULAR_PACKAGES = [
  "express", "react", "next", "lodash", "axios",
  "typescript", "openai", "requests", "flask",
] as const;

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost,
      );
    }
  }
  return dp[a.length]![b.length]!;
}

export const suspiciousPackageInstallRule: DetectionRule = {
  id: "suspicious-package-install",
  evaluate({ event }) {
    if (event.type !== "package_install") return [];

    const pkg = String(event.metadata.packageName ?? "").toLowerCase();
    const publishedDaysAgo = Number(event.metadata.publishedDaysAgo ?? 999);
    if (!pkg) return [];

    const typoTarget = POPULAR_PACKAGES.find(
      (p) => p !== pkg && levenshtein(pkg, p) <= 2,
    );
    const isNewPackage = publishedDaysAgo <= 7;

    if (!typoTarget && !isNewPackage) return [];

    const reason = typoTarget
      ? `Possible typosquat: "${pkg}" is similar to "${typoTarget}".`
      : `Package "${pkg}" appears newly published (${publishedDaysAgo} days ago).`;

    return [
      {
        title: "Suspicious Package Install",
        description: reason,
        severity: typoTarget ? "high" : "medium",
        chainEvents: [event.id],
        mitigation:
          "Pin trusted package versions and enforce package provenance validation.",
      },
    ];
  },
};
