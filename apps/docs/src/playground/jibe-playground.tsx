/**
 * The docs' live playground: a Jibe embed running Spin + SolidJS/React/Vue/Svelte/Vanilla.
 *
 * Mounted through `createJibeEmbed` from `@jibe/embed/sdk`. `vent.config.ts`
 * runs the framework plugin and `spin:stylesheet` inside the Jibe
 * workspace; COOP/COEP headers on the docs server enable
 * `SharedArrayBuffer` for Rolldown inside the Jibe iframe.
 */
import { createEffect, createSignal, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { withStartupTimeout } from "./embed-startup.ts";
import { createJibeEmbed, type EmbedChrome, type JibeEmbedHandle } from "@jibe/embed/sdk";
import { mode, palette, spacing, theme } from "@spinjs/kit";
import {
  demoPalettes,
  demoSpacings,
  designLanguages,
  isDesignLanguage,
  mergeThemeDocuments,
  resolveTheme,
} from "@spinjs/theme";
import { SUBJECT_HTML, type Subject } from "../../examples/shared.ts";
import { spinEmbedPluginModule } from "./spin-embed-plugin.ts";
import { embedShell } from "./embed-shell.ts";
import { ch, cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";
export type PlaygroundFramework = "vanilla" | "solid" | "react" | "vue" | "svelte";

interface FrameworkWiring {
  readonly ext: "ts" | "tsx";
  readonly plugin:
    | {
        readonly pkg: string;
        readonly statement: string;
        readonly call: string;
      }
    | undefined;
  readonly deps: Readonly<Record<string, string>>;
}

/** The Spin release the playground installs and pins: bump deliberately per release, then re-check /playground. */
const SPIN_VERSION = "0.3.1";

const FRAMEWORK_WIRING: Readonly<Record<PlaygroundFramework, FrameworkWiring>> = {
  vanilla: { ext: "ts", plugin: undefined, deps: {} },
  solid: {
    ext: "tsx",
    plugin: {
      pkg: "vite-plugin-solid",
      statement: 'import solid from "vite-plugin-solid";\n',
      call: "solid()",
    },
    deps: { "solid-js": "1.9.17", "vite-plugin-solid": "2.11.14" },
  },
  react: {
    ext: "tsx",
    plugin: undefined,
    deps: {
      react: "19.0.0",
      "react-dom": "19.0.0",
    },
  },
  vue: {
    ext: "ts",
    plugin: {
      pkg: "@vitejs/plugin-vue",
      statement: 'import vue from "@vitejs/plugin-vue";\n',
      call: "vue()",
    },
    deps: { vue: "3.5.13", "@vitejs/plugin-vue": "6.0.1" },
  },
  svelte: {
    ext: "ts",
    plugin: {
      pkg: "@sveltejs/vite-plugin-svelte",
      statement: 'import { svelte } from "@sveltejs/vite-plugin-svelte";\n',
      call: "svelte()",
    },
    deps: { svelte: "5.28.0", "@sveltejs/vite-plugin-svelte": "6.2.0" },
  },
};

export function ventConfig(framework: PlaygroundFramework): string {
  const wiring = FRAMEWORK_WIRING[framework];
  const pluginImport = wiring.plugin?.statement ?? "";
  const pluginCall = wiring.plugin === undefined ? "" : `${wiring.plugin.call},\n    `;
  return `import { defineVentConfig } from "vent/config";
${pluginImport}import { spinVent } from "https://esm.sh/@spinjs/dev@${SPIN_VERSION}/vent";
import { readdir, readFile } from "node:fs/promises";

// The sandbox externalizes @spinjs/dev to a CDN, where node:fs is a stub:
// the stylesheet plugin cannot read the workspace itself. This config is
// bundled, so its own fs calls see the workspace snapshot — it reads every
// file and hands the snapshot to spinVent as data. The entry imports by
// exact URL because bare subpath specs do not resolve through the sandbox
// registry for fresh releases; keep it pinned to SPIN_VERSION.
async function collectFiles(into: Record<string, string>, dir: string): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = dir === "." ? entry.name : dir + "/" + entry.name;
    if (entry.isDirectory()) {
      await collectFiles(into, path);
    } else if (entry.isFile()) {
      into[path] = await readFile(path, "utf8");
    }
  }
}

const files: Record<string, string> = {};
await collectFiles(files, ".");
const tokensText = files["spin/playground/tokens.json"];
if (tokensText === undefined) throw new Error("spinVent: spin/playground/tokens.json is missing from the workspace snapshot");

export default defineVentConfig({
  provider: "jspm.io",
  plugins: [
    ${pluginCall}spinVent({
      files,
      themes: { playground: JSON.parse(tokensText) },
      strictClasses: false,
      content: {
        filesystem: ["index.html", "src/**/*.{ts,tsx,vue,svelte,html}"],
        pipeline: { include: [/\\.(tsx?|jsx?|vue|svelte|html)($|\\?)/] },
      },
    }),
  ],
});
`;
}

const STUDIO_ORIGIN = typeof window === "undefined" ? "" : window.location.origin;

export function activeFileForFramework(framework: PlaygroundFramework): string {
  switch (framework) {
    case "solid":
    case "react":
      return "src/App.tsx";
    case "vue":
      return "src/App.vue";
    case "svelte":
      return "src/App.svelte";
    case "vanilla":
      return "index.html";
  }
}

function indentMarkup(markup: string, spaces: number): string {
  const pad = " ".repeat(spaces);
  return markup
    .trim()
    .split("\n")
    .map((line) => `${pad}${line}`)
    .join("\n");
}

function jsxMarkup(markup: string, framework: "solid" | "react"): string {
  let out = markup
    .trim()
    .replace(
      `onclick="this.closest('fieldset').querySelector('dialog').showModal()"`,
      `onClick={(e) => e.currentTarget.closest("fieldset")?.querySelector("dialog")?.showModal()}`,
    );
  if (framework === "react") {
    const attr = "class" + "Name=";
    out = out.replace(/\bfor=/g, "htmlFor=").replace(/(^|\s)class=/g, `$1${attr}`);
  }
  return indentMarkup(out, 4);
}

export function workspaceFiles(
  framework: PlaygroundFramework,
  subject: Subject,
  entry: string,
): Record<string, string> {
  const wiring = FRAMEWORK_WIRING[framework];
  const markup = SUBJECT_HTML[subject];
  const prelude = `import "spin/styles.css";\ndocument.documentElement.dataset.runtime = ${JSON.stringify(framework)};\n`;
  const common = {
    "package.json": `${JSON.stringify(
      {
        name: "spin-playground",
        private: true,
        type: "module",
        dependencies: {
          // Exact pins: the live demo installs whatever npm serves, so a
          // caret would silently adopt the next release before it is
          // verified here.
          "@spinjs/components": SPIN_VERSION,
          "@spinjs/dev": SPIN_VERSION,
          ...wiring.deps,
        },
      },
      null,
      2,
    )}\n`,
  };

  switch (framework) {
    case "solid":
      return {
        ...common,
        [entry]: `${prelude}import { render } from "solid-js/web";\nimport { App } from "./App.tsx";\n\nconst root = document.getElementById("app");\nif (root !== null) render(() => <App />, root);\n`,
        "src/App.tsx": `export function App() {\n  return (\n${jsxMarkup(markup, "solid")}\n  );\n}\n`,
      };
    case "react":
      return {
        ...common,
        [entry]: `${prelude}import { createRoot } from "react-dom/client";\nimport { App } from "./App.tsx";\n\nconst root = document.getElementById("app");\nif (root !== null) createRoot(root).render(<App />);\n`,
        "src/App.tsx": `export function App() {\n  return (\n${jsxMarkup(markup, "react")}\n  );\n}\n`,
      };
    case "vue":
      return {
        ...common,
        [entry]: `${prelude}import { createApp } from "vue";\nimport App from "./App.vue";\n\nconst root = document.getElementById("app");\nif (root !== null) createApp(App).mount(root);\n`,
        "src/App.vue": `<template>\n${indentMarkup(markup, 2)}\n</template>\n`,
      };
    case "svelte":
      return {
        ...common,
        [entry]: `${prelude}import { mount } from "svelte";\nimport App from "./App.svelte";\n\nconst root = document.getElementById("app");\nif (root !== null) mount(App, { target: root });\n`,
        "src/App.svelte": `${markup.trim()}\n`,
      };
    case "vanilla":
      return {
        ...common,
        [entry]: prelude,
      };
  }
}

function hostSeedFiles(): Record<string, string> {
  const scopedRegistry = import.meta.env["VITE_SPIN_SCOPED_REGISTRY"] as string | undefined;
  if (scopedRegistry === undefined || scopedRegistry === "") return {};
  return {
    "vent.json": `${JSON.stringify(
      { scopedRegistries: { "@spinjs": scopedRegistry } },
      null,
      2,
    )}\n`,
  };
}

export function resolveSpinJibeTheme(
  activeTheme: string,
  activeMode: string,
  activePalette = "",
  activeSpacing = "",
) {
  let doc = isDesignLanguage(activeTheme)
    ? designLanguages[activeTheme]
    : designLanguages.editorial;
  if (activePalette !== "") {
    const facet = demoPalettes[activePalette];
    if (facet !== undefined) doc = mergeThemeDocuments(doc, facet);
  }
  if (activeSpacing !== "") {
    const facet = demoSpacings[activeSpacing];
    if (facet !== undefined) doc = mergeThemeDocuments(doc, facet);
  }
  const fallback = resolveTheme(designLanguages.editorial, activeMode).values;
  const resolved = resolveTheme(doc, activeMode);
  const str = (key: string): string => {
    const val = resolved.values[key];
    if (typeof val === "string" && val.length > 0) return val;
    const base = fallback[key];
    return typeof base === "string" && base.length > 0 ? base : "";
  };
  return {
    preset: (activeMode === "dark" ? "dark" : "light") as "dark" | "light",
    bg: str("color.surface"),
    surface: str("color.surface-raised"),
    fg: str("color.text"),
    muted: str("color.text-muted"),
    border: str("color.border"),
    accent: str("color.primary"),
    previewBg: str("color.surface"),
  };
}

type LiveJibeEmbedHandle = JibeEmbedHandle;

export interface SpinEmbedProps {
  readonly files: Readonly<Record<string, string>>;
  readonly activeFile?: string;
  readonly visibleFiles?: ReadonlyArray<string>;
  readonly view?: "split" | "preview" | "code";
  readonly chrome?: EmbedChrome;
  readonly studio?: boolean;
  readonly framework?: PlaygroundFramework;
  readonly subject?: Subject;
  readonly height?: string;
  readonly onUpdating?: (updating: boolean) => void;
}

export function SpinEmbed(props: SpinEmbedProps): JSX.Element {
  const embedOrigin =
    (import.meta.env["VITE_JIBE_EMBED_ORIGIN"] as string | undefined) ?? "https://embed.jibe.run";
  let container: HTMLDivElement | undefined;
  let activeHandle: LiveJibeEmbedHandle | undefined;
  const [liveHandle, setLiveHandle] = createSignal<LiveJibeEmbedHandle | undefined>(undefined);
  const themedFiles = (
    framework: PlaygroundFramework,
    subject: Subject,
    themeName: string,
    modeName: string,
    paletteName: string,
    spacingName: string,
  ): Record<string, string> => {
    const wiring = FRAMEWORK_WIRING[framework];
    let doc = isDesignLanguage(themeName) ? designLanguages[themeName] : designLanguages.editorial;
    const activePalette = demoPalettes[paletteName];
    if (activePalette !== undefined) doc = mergeThemeDocuments(doc, activePalette);
    const activeSpacing = demoSpacings[spacingName];
    if (activeSpacing !== undefined) doc = mergeThemeDocuments(doc, activeSpacing);
    const themeJson = JSON.stringify(doc, null, 2);
    const inner =
      framework === "vanilla" ? `\n${indentMarkup(SUBJECT_HTML[subject], 6)}\n    ` : "";
    const entryKey = `src/main.${wiring.ext}`;
    const generated = workspaceFiles(framework, subject, entryKey);
    const paletteAttr = paletteName === "" ? "" : ` data-palette="${paletteName}"`;
    const spacingAttr = spacingName === "" ? "" : ` data-spacing="${spacingName}"`;
    return {
      ...generated,
      ...props.files,
      "vent.config.ts": ventConfig(framework),
      "spin.ts": `export default {
  themes: {},
  brand: "playground",
  strictness: "balanced",
  icons: { collection: "lucide" },
};
`,
      "spin/playground/brand.json": `${JSON.stringify({ name: "Playground" }, null, 2)}\n`,
      "spin/playground/tokens.json": `${themeJson}\n`,
      "index.html": embedShell(
        entryKey,
        inner,
        ` data-mode="${modeName}"${paletteAttr}${spacingAttr}`,
      ),
    };
  };
  let appliedFiles: Record<string, string> = {};
  let appliedSignature = "";
  let disposed = false;
  let updateTail: Promise<void> = Promise.resolve();
  let updateDepth = 0;
  const setUpdating = (on: boolean): void => {
    updateDepth += on ? 1 : -1;
    if (updateDepth < 0) updateDepth = 0;
    props.onUpdating?.(updateDepth > 0);
  };
  const [attempt, setAttempt] = createSignal(0);
  const [failure, setFailure] = createSignal<string | null>(null);

  /** Drop the dead session and mount again: the attempt re-runs the effect below. */
  const retry = (): void => {
    const previous = activeHandle;
    activeHandle = undefined;
    setLiveHandle(undefined);
    appliedFiles = {};
    setFailure(null);
    previous?.destroy();
    setAttempt((n) => n + 1);
  };
  onCleanup(() => {
    disposed = true;
    const handle = activeHandle;
    activeHandle = undefined;
    setLiveHandle(undefined);
    appliedFiles = {};
    handle?.destroy();
  });

  const mount = async (
    node: HTMLDivElement,
    files: Record<string, string>,
    signature: string,
  ): Promise<void> => {
    const seed = hostSeedFiles();
    if (disposed) {
      setUpdating(false);
      return;
    }
    const fw = props.framework ?? "solid";
    const defaultActive = activeFileForFramework(fw);
    const mounted = await createJibeEmbed(node, {
      embedOrigin,
      files: { ...files, ...seed },
      theme: resolveSpinJibeTheme(theme(), mode(), palette(), spacing()),
      activeFile: props.activeFile ?? defaultActive,
      visibleFiles: props.visibleFiles ?? [
        defaultActive,
        "spin/playground/tokens.json",
        "vent.config.ts",
        "package.json",
      ],
      chrome: props.chrome ?? "studio",
      pluginModules:
        props.studio === false ? [] : [spinEmbedPluginModule({ studioOrigin: STUDIO_ORIGIN })],
    });
    if (disposed) {
      mounted.destroy();
      setUpdating(false);
      return;
    }
    activeHandle = mounted;
    setLiveHandle(mounted);
    appliedFiles = { ...files, ...seed };
    appliedSignature = signature;
  };

  const run = async (
    node: HTMLDivElement,
    files: Record<string, string>,
    signature: string,
  ): Promise<void> => {
    if (disposed) return;
    if (activeHandle === undefined) {
      await mount(node, files, signature);
      return;
    }
    if (signature !== appliedSignature) {
      const previous = activeHandle;
      activeHandle = undefined;
      setLiveHandle(undefined);
      appliedFiles = {};
      previous.destroy();
      await mount(node, files, signature);
      return;
    }
    const seed = hostSeedFiles();
    if (disposed) return;
    const full = { ...files, ...seed };
    const remove = Object.keys(appliedFiles).filter((path) => full[path] === undefined);
    const changed =
      remove.length > 0 || Object.keys(full).some((path) => appliedFiles[path] !== full[path]);
    if (!changed) return;
    setUpdating(true);
    try {
      await activeHandle.client.apply({ write: full, remove });
      appliedFiles = full;
    } finally {
      setUpdating(false);
    }
  };

  createEffect(() => {
    const node = container;
    if (node === undefined) return undefined;
    const files = themedFiles(
      props.framework ?? "solid",
      props.subject ?? "fieldset",
      theme(),
      mode(),
      palette(),
      spacing(),
    );
    // The attempt rides the signature so a retry re-runs the mount below;
    // ordinary theme edits keep their signature and take the apply path.
    const signature = JSON.stringify([
      props.framework ?? "solid",
      props.visibleFiles ?? null,
      attempt(),
    ]);
    updateTail = updateTail
      .then(() =>
        withStartupTimeout(
          run(node, files, signature),
          30_000,
          "The playground took too long to start.",
        ),
      )
      .then(() => {
        if (!disposed) setFailure(null);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.message.includes("destroyed")) return;
        console.error("jibe embed update failed", error);
        if (!disposed) {
          setFailure(
            error instanceof Error && error.message !== ""
              ? error.message
              : "The playground failed to start.",
          );
        }
      });
    return undefined;
  });

  createEffect(() => {
    const h = liveHandle();
    const view = props.view ?? "split";
    const chrome = props.chrome ?? "studio";
    const activeFile = props.activeFile;
    const nextTheme = resolveSpinJibeTheme(theme(), mode(), palette(), spacing());
    const configure = h === undefined ? undefined : h.configure;
    if (typeof configure !== "function") return;
    void configure({
      view,
      chrome,
      ...(activeFile === undefined ? {} : { activeFile }),
      theme: nextTheme,
    }).catch((error: unknown) => {
      console.error("jibe embed configure failed", error);
    });
  });

  return (
    <div
      ref={(node) => {
        container = node;
      }}
      class={cx(
        ui({
          position: "relative",
          width: "full",
          overflow: "hidden",
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          boxShadow: tokens.shadow.sm,
        }),
        props.height ?? ui({ height: rem(28) }),
      )}
    >
      <Show when={failure()}>
        {(message) => (
          <div
            class={ui({
              position: "absolute",
              inset: 0,
              zIndex: 10,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: tokens.spacing[3],
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[6],
              textAlign: "center",
            })}
          >
            <div class={ui({ textStyle: "title" })}>The playground didn't start</div>
            <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>{message()}</p>
            <button type="button" class={button({ tone: "primary" })} onClick={retry}>
              Try again
            </button>
            <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              Or run the same example locally — see the{" "}
              <a href="/docs/getting-started/quickstart" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>Quickstart</a>.
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}
