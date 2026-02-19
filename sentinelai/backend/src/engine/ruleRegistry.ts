import { DetectionRule } from "../types/models.js";
import { dangerousCommandRule } from "../rules/dangerousCommandRule.js";
import { exfiltrationChainRule } from "../rules/exfiltrationChainRule.js";
import { promptInjectionRule } from "../rules/promptInjectionRule.js";
import { sensitiveFileAccessRule } from "../rules/sensitiveFileAccessRule.js";
import { suspiciousPackageInstallRule } from "../rules/suspiciousPackageInstallRule.js";
import { customRegexRule } from "../rules/customRegexRule.js";

const BUILT_IN_RULES: readonly DetectionRule[] = [
  sensitiveFileAccessRule,
  suspiciousPackageInstallRule,
  dangerousCommandRule,
  promptInjectionRule,
  exfiltrationChainRule,
  customRegexRule,
];

/**
 * Registry that maps rule IDs to their evaluate implementations.
 * Separates rule logic (here) from rule metadata/config (MemoryStore).
 */
export class RuleRegistry {
  private readonly _rules = new Map<string, DetectionRule>();

  constructor(rules: readonly DetectionRule[] = BUILT_IN_RULES) {
    for (const rule of rules) {
      this._rules.set(rule.id, rule);
    }
  }

  getAll(): DetectionRule[] {
    return Array.from(this._rules.values());
  }

  get(id: string): DetectionRule | undefined {
    return this._rules.get(id);
  }

  has(id: string): boolean {
    return this._rules.has(id);
  }
}

export const ruleRegistry = new RuleRegistry();
