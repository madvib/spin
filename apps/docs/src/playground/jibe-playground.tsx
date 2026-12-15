/**
 * The docs' live playground: a Jibe embed running Spin across five frameworks.
 * COOP/COEP headers on the docs server enable `SharedArrayBuffer` for Rolldown
 * inside the Jibe iframe.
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
import type { Subject } from "../../examples/subjects.ts";
import solidSubjectsSource from "../../examples/solid/subjects.tsx?raw";
import reactSubjectsSource from "../../examples/react/subjects.tsx?raw";
import vanillaSubjectsSource from "../../examples/vanilla/subjects.ts?raw";
import vueDialogSource from "../../examples/vue/subjects/DialogSubject.vue?raw";
import vueFieldsetSource from "../../examples/vue/subjects/FieldsetSubject.vue?raw";
import vueStatsSource from "../../examples/vue/subjects/StatsSubject.vue?raw";
import vueTokensSource from "../../examples/vue/subjects/TokensSubject.vue?raw";
import svelteDialogSource from "../../examples/svelte/subjects/DialogSubject.svelte?raw";
import svelteFieldsetSource from "../../examples/svelte/subjects/FieldsetSubject.svelte?raw";
import svelteStatsSource from "../../examples/svelte/subjects/StatsSubject.svelte?raw";
import svelteTokensSource from "../../examples/svelte/subjects/TokensSubject.svelte?raw";
import { spinEmbedPluginModule } from "./spin-embed-plugin.ts";
import { embedShell } from "./embed-shell.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";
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

/**
 * The Spin release the playground installs and pins: bump deliberately per
 * release, then re-check /playground. A local scoped registry overrides it
 * so a pre-release build runs without being on npm.
 */
const SPIN_VERSION = envString("VITE_SPIN_VERSION") ?? "0.4.0";

/** Startup budget for one embed mount/update round. */
const STARTUP_TIMEOUT_MS = 30_000;

/** No exact z-index token exists for the failure overlay's slot above the embed. */
const FAILURE_OVERLAY_Z_INDEX = 10;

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
      react: "19.3.1",
      "react-dom": "19.3.1",
    },
  },
  vue: {
    ext: "ts",
    plugin: {
      pkg: "@vitejs/plugin-vue",
      statement: 'import vue from "@vitejs/plugin-vue";\n',
      // `badge` is both a primitive export and a custom-element tag: without
      // isCustomElement, Vue resolves <badge> to the imported binding.
      call: 'vue({ template: { compilerOptions: { isCustomElement: (tag: string) => tag === "badge" } } })',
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
  // A scoped registry (VITE_SPIN_SCOPED_REGISTRY) serves @spinjs from its own
  // catalog: the bare specifier resolves through it. Without one, the public
  // CDN by exact URL is the only source for a freshly released version.
  const spinImport =
    envString("VITE_SPIN_SCOPED_REGISTRY") === undefined
      ? `import { spinVent } from "https://esm.sh/@spinjs/dev@${SPIN_VERSION}/vent";`
      : `import { spinVent } from "@spinjs/dev/vent";`;
  return `import { defineVentConfig } from "vent/config";
${pluginImport}${spinImport}
// Browser hosts must hand spinVent the wasm oxc parser (usage proofing
// hard-throws without one); pin matches @spinjs/dev's oxc-parser dep.
import { parseSync } from "oxc-parser";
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
      parseSync,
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
      return "src/main.ts";
  }
}

/** The subject component each framework file exports for a subject. */
const SUBJECT_COMPONENT = {
  fieldset: "FieldsetSubject",
  tokens: "TokensSubject",
  dialog: "DialogSubject",
  stats: "StatsSubject",
} as const satisfies Record<Subject, string>;

/** The vanilla builder each subject is mounted through. */
const SUBJECT_BUILDER = {
  fieldset: "fieldsetSubject",
  tokens: "tokensSubject",
  dialog: "dialogSubject",
  stats: "statsSubject",
} as const satisfies Record<Subject, string>;

const VUE_SUBJECT_SOURCES: Record<Subject, string> = {
  fieldset: vueFieldsetSource,
  tokens: vueTokensSource,
  dialog: vueDialogSource,
  stats: vueStatsSource,
};
const SVELTE_SUBJECT_SOURCES: Record<Subject, string> = {
  fieldset: svelteFieldsetSource,
  tokens: svelteTokensSource,
  dialog: svelteDialogSource,
  stats: svelteStatsSource,
};

/** One exported component/builder's source, sliced from the authored module. */
function sliceExport(source: string, name: string): string {
  let start = source.indexOf(`export function ${name}`);
  if (start < 0) start = source.indexOf(`function ${name}`);
  if (start < 0) return source;
  const nextExport = source.indexOf("\nexport function ", start + 1);
  const nextHelper = source.indexOf("\nfunction ", start + 1);
  const next = [nextExport, nextHelper].filter((i) => i >= 0).sort((a, b) => a - b)[0];
  return source.slice(start, next).trim();
}

/** Authored source for one subject in one framework, as the docs examples ship it. */
export function subjectSource(framework: PlaygroundFramework, subject: Subject): string {
  switch (framework) {
    case "vue":
      return VUE_SUBJECT_SOURCES[subject];
    case "svelte":
      return SVELTE_SUBJECT_SOURCES[subject];
    case "vanilla": {
      const builder = SUBJECT_BUILDER[subject];
      const fn = sliceExport(vanillaSubjectsSource, builder);
      return builder === "statsSubject"
        ? `${sliceExport(vanillaSubjectsSource, "statBlock") !== vanillaSubjectsSource ? `${sliceExport(vanillaSubjectsSource, "statBlock")}\n\n` : ""}${fn}`
        : fn;
    }
    case "solid":
    case "react": {
      const source = framework === "solid" ? solidSubjectsSource : reactSubjectsSource;
      const fn = sliceExport(source, SUBJECT_COMPONENT[subject]);
      if (subject !== "tokens") return fn;
      const rowsStart = source.indexOf("const TOKEN_ROWS");
      const rows = source.slice(rowsStart, source.indexOf("export function TokensSubject")).trim();
      return `${rows}\n\n${fn}`;
    }
  }
}

export function workspaceFiles(
  framework: PlaygroundFramework,
  subject: Subject,
  entry: string,
): Record<string, string> {
  const wiring = FRAMEWORK_WIRING[framework];
  const component = SUBJECT_COMPONENT[subject];
  // The embed workspace's brand is `playground` (spin/playground/tokens.json),
  // so its generated DS modules live under `playground-ui/`. Subject sources
  // are authored against the docs' own brand (`minimal-ui`); the workspace
  // serves the same files under `playground-ui`.
  const ds = (source: string): string => source.replaceAll("minimal-ui/", "playground-ui/");
  const prelude = `import "playground-ui/styles.css";\ndocument.documentElement.dataset.runtime = ${JSON.stringify(framework)};\n`;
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
          "@spinjs/runtime": SPIN_VERSION,
          "@spinjs/dev": SPIN_VERSION,
          "oxc-parser": "0.126.0",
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
        "src/subjects.tsx": ds(solidSubjectsSource),
        "src/App.tsx": `import { ${component} } from "./subjects.tsx";\n\nexport function App() {\n  return <${component} />;\n}\n`,
      };
    case "react":
      return {
        ...common,
        [entry]: `${prelude}import { createRoot } from "react-dom/client";\nimport { App } from "./App.tsx";\n\nconst root = document.getElementById("app");\nif (root !== null) createRoot(root).render(<App />);\n`,
        "src/subjects.tsx": ds(reactSubjectsSource),
        "src/App.tsx": `import { ${component} } from "./subjects.tsx";\n\nexport function App() {\n  return <${component} />;\n}\n`,
      };
    case "vue":
      return {
        ...common,
        [entry]: `${prelude}import { createApp } from "vue";\nimport App from "./App.vue";\n\nconst root = document.getElementById("app");\nif (root !== null) createApp(App).mount(root);\n`,
        "src/subjects/FieldsetSubject.vue": ds(vueFieldsetSource),
        "src/subjects/TokensSubject.vue": ds(vueTokensSource),
        "src/subjects/DialogSubject.vue": ds(vueDialogSource),
        "src/subjects/StatsSubject.vue": ds(vueStatsSource),
        "src/App.vue": `<script setup>\nimport ${component} from "./subjects/${component}.vue";\n</script>\n\n<template>\n  <${component} />\n</template>\n`,
      };
    case "svelte":
      return {
        ...common,
        [entry]: `${prelude}import { mount } from "svelte";\nimport App from "./App.svelte";\n\nconst root = document.getElementById("app");\nif (root !== null) mount(App, { target: root });\n`,
        "src/subjects/FieldsetSubject.svelte": ds(svelteFieldsetSource),
        "src/subjects/TokensSubject.svelte": ds(svelteTokensSource),
        "src/subjects/DialogSubject.svelte": ds(svelteDialogSource),
        "src/subjects/StatsSubject.svelte": ds(svelteStatsSource),
        "src/App.svelte": `<script>\n  import ${component} from "./subjects/${component}.svelte";\n</script>\n\n<${component} />\n`,
      };
    case "vanilla": {
      const builder = SUBJECT_BUILDER[subject];
      return {
        ...common,
        [entry]: `${prelude}import { ${builder} } from "./subjects.ts";\n\ndocument.getElementById("app")!.replaceChildren(${builder}());\n`,
        "src/subjects.ts": ds(vanillaSubjectsSource),
      };
    }
  }
}

function envString(key: string): string | undefined {
  const value: unknown = import.meta.env[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

function hostSeedFiles(): Record<string, string> {
  const scopedRegistry = envString("VITE_SPIN_SCOPED_REGISTRY");
  if (scopedRegistry === undefined) return {};
  return {
    "vent.json": `${JSON.stringify(
      { scopedRegistries: { "@spinjs": scopedRegistry } },
      null,
      2,
    )}\n`,
  };
}

function themeDocument(themeName: string, paletteName: string, spacingName: string) {
  let doc = isDesignLanguage(themeName) ? designLanguages[themeName] : designLanguages.minimal;
  const paletteFacet = demoPalettes[paletteName];
  if (paletteFacet !== undefined) doc = mergeThemeDocuments(doc, paletteFacet);
  const spacingFacet = demoSpacings[spacingName];
  if (spacingFacet !== undefined) doc = mergeThemeDocuments(doc, spacingFacet);
  return doc;
}

export function resolveSpinJibeTheme(
  activeTheme: string,
  activeMode: string,
  activePalette = "",
  activeSpacing = "",
) {
  const doc = themeDocument(activeTheme, activePalette, activeSpacing);
  const fallback = resolveTheme(designLanguages.minimal, activeMode).values;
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
  const embedOrigin = envString("VITE_JIBE_EMBED_ORIGIN") ?? "https://embed.jibe.run";
  let container: HTMLDivElement | undefined;
  let activeHandle: JibeEmbedHandle | undefined;
  const [liveHandle, setLiveHandle] = createSignal<JibeEmbedHandle | undefined>(undefined);
  const themedFiles = (
    framework: PlaygroundFramework,
    subject: Subject,
    themeName: string,
    modeName: string,
    paletteName: string,
    spacingName: string,
  ): Record<string, string> => {
    const wiring = FRAMEWORK_WIRING[framework];
    const themeJson = JSON.stringify(themeDocument(themeName, paletteName, spacingName), null, 2);
    const inner = "";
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

  /** Drop the live session: clears the handle/signal/files and destroys it. */
  const teardownHandle = (): void => {
    const previous = activeHandle;
    activeHandle = undefined;
    setLiveHandle(undefined);
    appliedFiles = {};
    appliedSignature = "";
    previous?.destroy();
  };

  /** Drop the dead session and mount again: the attempt re-runs the effect below. */
  const retry = (): void => {
    teardownHandle();
    setFailure(null);
    setAttempt((n) => n + 1);
  };
  onCleanup(() => {
    disposed = true;
    teardownHandle();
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
        ...Object.keys(files).filter(
          (path) => path.startsWith("src/subjects") || /^src\/main\./.test(path),
        ),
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
    // Temporary diagnostic hook for timing probes; removed after use.
    (window as unknown as { __spinEmbed?: unknown }).__spinEmbed = mounted;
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
      teardownHandle();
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
          STARTUP_TIMEOUT_MS,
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
              zIndex: FAILURE_OVERLAY_Z_INDEX,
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
