/** Scaffold text for a bundler config that wires the spin plugin. */

const SPIN_PLUGIN_SPECIFIER = "@spinjs/dev/plugin";
const BUNDLERS = ["vite", "rspack", "webpack", "rollup", "rolldown", "esbuild", "bun"] as const;
const BUNDLER_PATTERN = BUNDLERS.join("|");

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const WIRED_PATTERN = new RegExp(
  `@spinjs/config|\\bspin\\s*\\(|\\bspin\\.(?:${BUNDLER_PATTERN})\\s*\\(`,
);

export function configScaffoldText(
  bundler: string,
  _options?: {
    readonly themesDir?: string;
    readonly componentsDir?: string;
    readonly prefix?: string;
  },
): { filename: string; text: string } {
  switch (bundler) {
    case "rspack":
      return {
        filename: "rspack.config.ts",
        text: `import { defineConfig } from "@rspack/cli";
import { spin } from "${SPIN_PLUGIN_SPECIFIER}";

export default defineConfig({
  plugins: [spin.rspack()],
});
`,
      };
    case "webpack":
      return {
        filename: "webpack.config.mjs",
        text: `import { spin } from "${SPIN_PLUGIN_SPECIFIER}";

export default {
  plugins: [spin.webpack()],
};
`,
      };
    case "rollup":
      return {
        filename: "rollup.config.mjs",
        text: `import { spin } from "${SPIN_PLUGIN_SPECIFIER}";

export default {
  plugins: [spin.rollup()],
};
`,
      };
    case "rolldown":
      return {
        filename: "rolldown.config.ts",
        text: `import { spin } from "${SPIN_PLUGIN_SPECIFIER}";
import { defineConfig } from "rolldown";

export default defineConfig({
  plugins: [spin.rolldown()],
});
`,
      };
    case "esbuild":
      return {
        filename: "spin.config.ts",
        text: `import { spin } from "${SPIN_PLUGIN_SPECIFIER}";

export const plugins = [spin.esbuild()];
`,
      };
    case "bun":
      return {
        filename: "spin.config.ts",
        text: `import { spin } from "${SPIN_PLUGIN_SPECIFIER}";

export const plugins = [spin.bun()];
`,
      };
    case "vite":
      return {
        filename: "vite.config.ts",
        text: `import { defineConfig } from "vite";
import { spin } from "${SPIN_PLUGIN_SPECIFIER}";

export default defineConfig({
  plugins: [spin.vite()],
});
`,
      };
    default:
      throw new Error(`unknown bundler "${bundler}" — expected one of ${BUNDLERS.join(", ")}`);
  }
}

export function wireConfigText(
  source: string,
  bundler: string,
  _options?: {
    readonly themesDir?: string;
    readonly componentsDir?: string;
    readonly prefix?: string;
  },
): string {
  if (isWired(source)) return source;
  if (
    (bundler === "webpack" || bundler === "rollup") &&
    /\brequire\s*\(|\bmodule\.exports\b/.test(source)
  ) {
    throw new Error(
      "spin init cannot wire a CommonJS webpack/rollup config; use an ESM config or add the plugin manually.",
    );
  }
  const importLine = `import { spin } from "${SPIN_PLUGIN_SPECIFIER}";`;
  const binding = spinBinding(source);
  const call = `${binding ?? "spin"}.${bundler}()`;
  let result = source;
  if (binding === undefined) {
    const importRegex = /^import\b[\s\S]*?;\s*$/gm;
    let lastEnd = 0;
    let m: RegExpExecArray | null;
    while ((m = importRegex.exec(result)) !== null) {
      lastEnd = m.index + m[0].length;
    }
    if (lastEnd > 0) {
      result = result.slice(0, lastEnd) + "\n" + importLine + result.slice(lastEnd);
    } else {
      result = importLine + "\n" + result;
    }
  }
  const arrayRegex = /plugins\s*:\s*\[/;
  if (arrayRegex.test(result)) {
    result = result.replace(arrayRegex, (match) => `${match}${call}, `);
  } else {
    const objRegex = /defineConfig\s*\(\s*\{|export\s+default\s*\{|module\.exports\s*=\s*\{/;
    if (!objRegex.test(result)) {
      throw new Error(
        `spin init cannot wire a ${bundler} config automatically; add the plugin manually.`,
      );
    }
    result = result.replace(objRegex, (match) => `${match}\n  plugins: [${call}],`);
  }
  return result;
}

function spinBinding(source: string): string | undefined {
  const imports = new RegExp(
    `\\bimport\\s*\\{([^}]*)\\}\\s*from\\s*["']${escapeRegExp("@spinjs/dev")}(?:/(?:vite|plugin))?["']`,
    "g",
  );
  for (const match of source.matchAll(imports)) {
    for (const member of (match[1] ?? "").split(",")) {
      const binding = /^\s*spin(?:\s+as\s+([\w$]+))?\s*$/.exec(member);
      if (binding !== null) return binding[1] ?? "spin";
    }
  }
  return undefined;
}

export function isWired(source: string): boolean {
  if (WIRED_PATTERN.test(source)) return true;
  const binding = spinBinding(source);
  if (binding === undefined) return false;
  const escaped = escapeRegExp(binding);
  return new RegExp(`(?:^|[^\\w$])${escaped}\\s*\\.(?:${BUNDLER_PATTERN})\\s*\\(`).test(source);
}
