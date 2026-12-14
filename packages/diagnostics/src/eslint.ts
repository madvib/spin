/**
 * The ESLint plugin: the same rule objects as oxlint, named `spin/<rule>`.
 * Types are written out, not imported from ESLint, so this package carries
 * no linter dependency; `tests/eslint.test.ts` runs the shapes against real ESLint.
 */

import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import packageJson from "../package.json" with { type: "json" };
import { warmIfLinterHost } from "./generated.ts";
import { type GateNode, type GateRule, type GateSchema, RULE_NAMES, RULES } from "./rules.ts";

/** ESLint flat-config rule shape; node/context are `unknown` so no ESLint types are needed. */
export interface EslintRule {
  readonly meta: {
    /** A problem (error) or a suggestion (warning). */
    readonly type: "problem" | "suggestion";
    /** Whether the rule offers edits. ESLint refuses them without it. */
    readonly fixable?: "code";
    readonly docs: { readonly description: string };
    readonly schema: GateSchema[];
    readonly messages: Record<string, string>;
  };
  create(context: unknown): Record<string, (node: unknown) => void>;
}

/** ESLint flat-config plugin shape. */
export interface EslintPlugin {
  readonly meta: { readonly name: string; readonly version: string };
  readonly rules: Record<string, EslintRule>;
  configs: Record<string, EslintConfig[]>;
}

/** A flat config object, as far as the plugin's own preset needs one. */
export interface EslintConfig {
  readonly name?: string;
  readonly files?: string[];
  readonly plugins?: Record<string, EslintPlugin>;
  readonly rules?: Record<string, "error" | "warn" | "off">;
}

/** The rules in ESLint's shape. The cast is the one boundary; real-ESLint tests prove it holds. */
export const rules = RULES as unknown as Record<string, EslintRule>;

/** Every rule's name, in the order the plugin declares them. */
export const ruleNames = RULE_NAMES;

/** The plugin; `configs.recommended` below is its preset. Warming at load: linter visitors are sync, with no async hook. */
installNativeOxcParser();
await warmIfLinterHost();

export const plugin: EslintPlugin = {
  meta: { name: "spin", version: packageJson.version },
  rules,
  configs: {},
};

plugin.configs.recommended = [
  {
    name: "spin/recommended",
    files: ["**/*.js", "**/*.jsx", "**/*.ts", "**/*.tsx", "**/*.html", "**/*.vue", "**/*.svelte"],
    plugins: { spin: plugin },
    rules: {
      "spin/closed-vocabulary": "error",
      "spin/no-handwritten-tokens": "error",
      "spin/max-file-lines": "warn",
    },
  },
];

/** The node shape the rules read, for a consumer writing their own. */
export type { GateNode, GateRule, GateSchema };

export default plugin;
