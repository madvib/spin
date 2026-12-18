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
import type { PlaygroundFramework, Subject } from "../../examples/subjects.ts";
import solidMainSource from "../../examples/solid/main.tsx?raw";
import reactMainSource from "../../examples/react/main.tsx?raw";
import vueMainSource from "../../examples/vue/main.ts?raw";
import svelteMainSource from "../../examples/svelte/main.ts?raw";
import vanillaMainSource from "../../examples/vanilla/main.ts?raw";
import capacityMeterSource from "../../examples/shared/capacity-meter.spin?raw";
import dialogComponentSource from "../../examples/shared/dialog.spin?raw";
import selectComponentSource from "../../examples/shared/select.spin?raw";
import capacityPrimitiveSource from "../../examples/shared/capacity.primitive.ts?raw";
import solidStylesSource from "../../examples/solid/subjects/Styles.tsx?raw";
import solidPrimitivesSource from "../../examples/solid/subjects/Primitives.tsx?raw";
import solidComponentSource from "../../examples/solid/subjects/Component.tsx?raw";
import reactStylesSource from "../../examples/react/subjects/Styles.tsx?raw";
import reactPrimitivesSource from "../../examples/react/subjects/Primitives.tsx?raw";
import reactComponentSource from "../../examples/react/subjects/Component.tsx?raw";
import vanillaStylesSource from "../../examples/vanilla/subjects/styles.ts?raw";
import vanillaPrimitivesSource from "../../examples/vanilla/subjects/primitives.ts?raw";
import vanillaComponentSource from "../../examples/vanilla/subjects/component.ts?raw";
import vueStylesSource from "../../examples/vue/subjects/Styles.vue?raw";
import vuePrimitivesSource from "../../examples/vue/subjects/Primitives.vue?raw";
import vueComponentSource from "../../examples/vue/subjects/Component.vue?raw";
import svelteStylesSource from "../../examples/svelte/subjects/Styles.svelte?raw";
import sveltePrimitivesSource from "../../examples/svelte/subjects/Primitives.svelte?raw";
import svelteComponentSource from "../../examples/svelte/subjects/Component.svelte?raw";
import { embedShell } from "./embed-shell.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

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
      call: 'vue({ template: { compilerOptions: { isCustomElement: (tag: string) => tag === "badge" || tag.startsWith("spin-") || tag.startsWith("playground-") } } })',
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
  // A scoped registry (VITE_SPIN_SCOPED_REGISTRY) serves @spinjs tarballs
  // under `${registry}/npm:<pkg>@<ver>/<file>`; import by exact URL there.
  // Without one, the public CDN by exact URL is the only source for a
  // freshly released version.
  const scopedRegistry = envString("VITE_SPIN_SCOPED_REGISTRY");
  const spinImport =
    scopedRegistry === undefined
      ? `import { spinVent } from "https://esm.sh/@spinjs/dev@${SPIN_VERSION}/vent";`
      : `import { spinVent } from "${scopedRegistry.replace(/\/+$/, "")}/npm:@spinjs/dev@${SPIN_VERSION}/dist/plugin/vent.js";`;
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
      elementPrefix: "playground",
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

const SOLID_SUBJECT_SOURCES: Record<Subject, string> = {
  styles: solidStylesSource,
  primitives: solidPrimitivesSource,
  component: solidComponentSource,
};
const REACT_SUBJECT_SOURCES: Record<Subject, string> = {
  styles: reactStylesSource,
  primitives: reactPrimitivesSource,
  component: reactComponentSource,
};
const VANILLA_SUBJECT_SOURCES: Record<Subject, string> = {
  styles: vanillaStylesSource,
  primitives: vanillaPrimitivesSource,
  component: vanillaComponentSource,
};
const VUE_SUBJECT_SOURCES: Record<Subject, string> = {
  styles: vueStylesSource,
  primitives: vuePrimitivesSource,
  component: vueComponentSource,
};
const SVELTE_SUBJECT_SOURCES: Record<Subject, string> = {
  styles: svelteStylesSource,
  primitives: sveltePrimitivesSource,
  component: svelteComponentSource,
};

/** Authored source for one subject in one framework, as the docs examples ship it. */
export function subjectSource(framework: PlaygroundFramework, subject: Subject): string {
  switch (framework) {
    case "solid":
      return SOLID_SUBJECT_SOURCES[subject];
    case "react":
      return REACT_SUBJECT_SOURCES[subject];
    case "vue":
      return VUE_SUBJECT_SOURCES[subject];
    case "svelte":
      return SVELTE_SUBJECT_SOURCES[subject];
    case "vanilla":
      return VANILLA_SUBJECT_SOURCES[subject];
  }
}

const HOST_ONLY = /(^|\/)vent\.config\.ts$|(^|\/)vent\.json$|(^|\/)index\.html$|(^|\/)main\.(ts|tsx)$/;

/** The one example file a snippet project contains for `subject`. */
export function subjectFilePath(framework: PlaygroundFramework, subject: Subject): string {
  switch (framework) {
    case "solid":
    case "react":
      return "src/App.tsx";
    case "vue":
      return "src/App.vue";
    case "svelte":
      return "src/App.svelte";
    case "vanilla":
      return `src/${subject}.ts`;
  }
}

export const DIALOG_FILE = "spin/components/dialog.spin";

export function workspaceFiles(
  framework: PlaygroundFramework,
  subject: Subject,
  entry: string,
): Record<string, string> {
  const wiring = FRAMEWORK_WIRING[framework];
  const prelude = `import "playground-ui/styles.css";\ndocument.documentElement.dataset.runtime = ${JSON.stringify(framework)};\n`;
  const mainSource = (source: string, from: string, to: string): string =>
    source.replace(from, to);
  const common = {
    "spin/primitives/capacity.primitive.ts": capacityPrimitiveSource,
    "spin/components/capacity-meter.spin": capacityMeterSource,
    [DIALOG_FILE]: dialogComponentSource,
    "spin/components/select.spin": selectComponentSource,
    "package.json": `${JSON.stringify(
      {
        name: "spin-playground",
        private: true,
        type: "module",
        dependencies: {
          // Exact pins: the live demo installs whatever npm serves, so a
          // caret would silently adopt the next release before it is
          // verified here.
          "@spinjs/spin": SPIN_VERSION,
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
        [entry]: `${prelude}${mainSource(solidMainSource, "./subjects/Styles.tsx", "./App.tsx")}\n\nconst root = document.getElementById("app");\nif (root !== null) mount(root);\n`,
        "src/App.tsx": SOLID_SUBJECT_SOURCES[subject],
      };
    case "react":
      return {
        ...common,
        [entry]: `${prelude}${mainSource(reactMainSource, "./subjects/Styles.tsx", "./App.tsx")}\n\nconst root = document.getElementById("app");\nif (root !== null) mount(root);\n`,
        "src/App.tsx": REACT_SUBJECT_SOURCES[subject],
      };
    case "vue":
      return {
        ...common,
        [entry]: `${prelude}${mainSource(vueMainSource, "./subjects/Styles.vue", "./App.vue")}\n\nconst root = document.getElementById("app");\nif (root !== null) mount(root);\n`,
        "src/App.vue": VUE_SUBJECT_SOURCES[subject],
      };
    case "svelte":
      return {
        ...common,
        [entry]: `${prelude}${mainSource(svelteMainSource, "./subjects/Styles.svelte", "./App.svelte")}\n\nconst root = document.getElementById("app");\nif (root !== null) mount(root);\n`,
        "src/App.svelte": SVELTE_SUBJECT_SOURCES[subject],
      };
    case "vanilla":
      return {
        ...common,
        [entry]: `${prelude}${mainSource(vanillaMainSource, "./subjects/styles.ts", `./${subject}.ts`)}\n\nconst root = document.getElementById("app");\nif (root !== null) mount(root);\n`,
        [`src/${subject}.ts`]: VANILLA_SUBJECT_SOURCES[subject],
      };
  }
}

function envString(key: string): string | undefined {
  const value: unknown = import.meta.env[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

function hostSeedFiles(): Record<string, string> {
  const scopedRegistry = envString("VITE_SPIN_SCOPED_REGISTRY");
  if (scopedRegistry === undefined) return {};
  const base = scopedRegistry.replace(/\/+$/, "");
  return {
    "vent.json": `${JSON.stringify(
      {
        scopedRegistries: { "@spinjs": scopedRegistry },
        importMap: {
          "@spinjs/spin": `${base}/npm:@spinjs/spin@${SPIN_VERSION}/dist/index.js`,
          "@spinjs/spin/primitives": `${base}/npm:@spinjs/spin@${SPIN_VERSION}/dist/primitives.js`,
          "@spinjs/spin/machines": `${base}/npm:@spinjs/spin@${SPIN_VERSION}/dist/machines.js`,
          "@spinjs/dev/vent": `${base}/npm:@spinjs/dev@${SPIN_VERSION}/dist/plugin/vent.js`,
          // Third-party bare deps of the traced vent graph, pinned to the
          // same versions @spinjs/dev depends on.
          valibot: "https://esm.sh/valibot@^1.0.0",
          "oxc-parser": "https://esm.sh/oxc-parser@0.126.0",
          "@iconify-json/carbon/icons.json": "https://cdn.jsdelivr.net/npm/@iconify-json/carbon@1.2.28/icons.json",
          "@iconify-json/carbon/info.json": "https://cdn.jsdelivr.net/npm/@iconify-json/carbon@1.2.28/info.json",
          "@iconify-json/lucide/icons.json": "https://cdn.jsdelivr.net/npm/@iconify-json/lucide@1.2.0/icons.json",
          "@iconify-json/lucide/info.json": "https://cdn.jsdelivr.net/npm/@iconify-json/lucide@1.2.0/info.json",
          "@iconify-json/material-symbols/icons.json": "https://cdn.jsdelivr.net/npm/@iconify-json/material-symbols@1.2.95/icons.json",
          "@iconify-json/material-symbols/info.json": "https://cdn.jsdelivr.net/npm/@iconify-json/material-symbols@1.2.95/info.json",
          "@iconify-json/ph/icons.json": "https://cdn.jsdelivr.net/npm/@iconify-json/ph@1.2.2/icons.json",
          "@iconify-json/ph/info.json": "https://cdn.jsdelivr.net/npm/@iconify-json/ph@1.2.2/info.json",
          "@iconify-json/tabler/icons.json": "https://cdn.jsdelivr.net/npm/@iconify-json/tabler@1.2.42/icons.json",
          "@iconify-json/tabler/info.json": "https://cdn.jsdelivr.net/npm/@iconify-json/tabler@1.2.42/info.json",
        },
      },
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
  let mountInFlight: Promise<void> | undefined;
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

  const withHidden = (
    record: Record<string, string>,
  ): Record<string, string | { code: string; hidden: boolean }> =>
    Object.fromEntries(
      Object.entries(record).map(([path, code]) => [
        path,
        HOST_ONLY.test(path) ? { code, hidden: true } : code,
      ]),
    );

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
    const activeFile = props.activeFile ?? subjectFilePath(fw, props.subject ?? "styles");
    const mounted = await createJibeEmbed(node, {
      embedOrigin,
      files: withHidden({ ...files, ...seed }),
      theme: resolveSpinJibeTheme(theme(), mode(), palette(), spacing()),
      activeFile,
      visibleFiles: props.visibleFiles ?? Object.keys(files).filter((path) => !HOST_ONLY.test(path)),
      chrome: props.chrome ?? "studio",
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
      mountInFlight ??= mount(node, files, signature).finally(() => {
        mountInFlight = undefined;
      });
      await mountInFlight;
      return;
    }
    if (signature !== appliedSignature) {
      const seed = hostSeedFiles();
      const full = { ...files, ...seed };
      setUpdating(true);
      try {
        await activeHandle.reset({
          files: withHidden(full),
          activeFile: props.activeFile ?? subjectFilePath(props.framework ?? "solid", props.subject ?? "styles"),
        });
        appliedFiles = full;
        appliedSignature = signature;
      } catch {
        teardownHandle();
        await mount(node, files, signature);
      } finally {
        setUpdating(false);
      }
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
      await activeHandle.apply({ write: withHidden(full), remove });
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
      props.subject ?? "styles",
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
    const nextTheme = resolveSpinJibeTheme(theme(), mode(), palette(), spacing());
    const configure = h === undefined ? undefined : h.configure;
    if (typeof configure !== "function") return;
    void configure({
      view,
      chrome,
      theme: nextTheme,
    }).catch((error: unknown) => {
      console.error("jibe embed configure failed", error);
    });
  });

  createEffect(() => {
    const handle = liveHandle();
    const file = props.activeFile;
    if (handle === undefined || file === undefined) return;
    void handle.setActiveFile(file).catch((error: unknown) => {
      console.error("jibe embed file selection failed", error);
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
