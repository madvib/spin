/**
 * What an uno config that wires spin looks like, as text.
 */
export interface SpinConfigOptions {
  readonly include?: readonly string[];
}

export function spinConfig(options: SpinConfigOptions = {}) {
  return { spin: true, include: [...options.include ?? []] };
}


export function configScaffoldText(
  bundler: string = "vite",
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
import { spin } from "@spinjs/dev/vite";

export default defineConfig({
  plugins: [spin.rspack()],
});
`,
      };
    case "webpack":
      return {
        filename: "webpack.config.mjs",
        text: `import { spin } from "@spinjs/dev/vite";

export default {
  plugins: [spin.webpack()],
};
`,
      };
    case "rollup":
      return {
        filename: "rollup.config.mjs",
        text: `import { spin } from "@spinjs/dev/vite";

export default {
  plugins: [spin.rollup()],
};
`,
      };
    case "rolldown":
      return {
        filename: "rolldown.config.ts",
        text: `import { spin } from "@spinjs/dev/vite";
import { defineConfig } from "rolldown";

export default defineConfig({
  plugins: [spin.rolldown()],
});
`,
      };
    case "esbuild":
      return {
        filename: "spin.config.ts",
        text: `import { spin } from "@spinjs/dev/vite";

export const plugins = [spin.esbuild()];
`,
      };
    case "bun":
      return {
        filename: "spin.config.ts",
        text: `import { spin } from "@spinjs/dev/vite";

export const plugins = [spin.bun()];
`,
      };
    case "vite":
    default:
      return {
        filename: "vite.config.ts",
        text: `import { defineConfig } from "vite";
import { spin } from "@spinjs/dev/vite";

export default defineConfig({
  plugins: [spin.vite()],
});
`,
      };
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
  if (isWiredSource(source)) return source;
  if (
    (bundler === "webpack" || bundler === "rollup") &&
    /\brequire\s*\(|\bmodule\.exports\b/.test(source)
  ) {
    throw new Error(
      "spin init cannot wire a CommonJS webpack/rollup config; use an ESM config or add the plugin manually.",
    );
  }
  const importLine = 'import { spin } from "@spinjs/dev/vite";';
  const call = `spin.${bundler}()`;
  let result = source;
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
  const arrayRegex = /plugins\s*:\s*\[/;
  if (arrayRegex.test(result)) {
    result = result.replace(arrayRegex, (match) => `${match}${call}, `);
  } else {
    const objRegex = /defineConfig\s*\(\s*\{|export\s+default\s*\{|module\.exports\s*=\s*\{/;
    result = result.replace(objRegex, (match) => `${match}\n  plugins: [${call}],`);
  }
  return result;
}

function isWiredSource(source: string): boolean {
  return /@spinjs\/dev|@spinjs\/config|spin\s*\(|spin\.(?:vite|rspack|webpack|rollup|rolldown|esbuild|bun)\s*\(|@spinjs\/preset|spinPreset/.test(
    source,
  );
}