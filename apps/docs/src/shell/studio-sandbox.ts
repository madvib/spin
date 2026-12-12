/**
 * Browser-side Studio RPC host for static deployments (`/__spin/jibe-studio/`).
 *
 * Answers `studio-bridge.js` MessageChannel calls entirely in memory using
 * `@spinjs/theme` (plus the preset's example and component tables) so
 * `/studio` boots and edits live on static hosts (Cloudflare Pages) with no
 * Node daemon.
 */
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { componentExamples } from "@spinjs/primitives/fixtures";
import {
  demoPalettes,
  demoSpacings,
  designLanguages,
  expandExtends,
  generateThemeCss,
  isDesignLanguage,
  judgeComposedTree,
  parseDocument,
  parseTokens,
  removeToken,
  renameToken,
  setToken,
  themeGates,
  themeModes,
  treeToJson,
  type Mode,
  type ThemeDocument,
} from "@spinjs/theme";
import { documentDefaults, fontFaces, readFonts } from "@spinjs/theme/base";

interface StudioBridgeCall {
  readonly id: number;
  readonly path: string;
  readonly body: string;
}

export function attachStudioSandbox(
  getFrame: () => HTMLIFrameElement | undefined,
  getInitialLanguage: () => string,
): { readonly onLoad: () => void; readonly dispose: () => void } {
  const initialLang = isDesignLanguage(getInitialLanguage()) ? getInitialLanguage() : "editorial";
  const themes = new Map<string, string>([
    ["acme", JSON.stringify(designLanguages[initialLang as keyof typeof designLanguages], null, 2)],
  ]);
  let activeTheme = "acme";
  let connected = false;

  const listThemes = () =>
    [...themes.entries()].map(([name, text]) => ({
      name,
      text,
      file: `spin/${name}/tokens.json`,
      origin: "brand" as const,
    }));

  const handleCall = async (path: string, input: Record<string, unknown>): Promise<unknown> => {
    switch (path) {
      case "project/current":
      case "project/detect":
        return {
          root: "/app",
          spin: true,
          uno: true,
          wired: true,
          themes: [...themes.keys()],
        };
      case "project/themes/list":
        return listThemes();
      case "project/themes/read": {
        const name = String(input["name"] ?? activeTheme);
        return { text: themes.get(name) ?? null };
      }
      case "project/themes/write": {
        const name = String(input["name"] ?? activeTheme);
        const text = String(input["text"] ?? "");
        themes.set(name, text);
        return { error: null };
      }
      case "project/themes/copy": {
        const from = String(input["from"] ?? activeTheme);
        const to = String(input["to"] ?? "");
        const src = themes.get(from);
        if (src === undefined || to === "") return { error: "Unknown source theme" };
        themes.set(to, src);
        return { error: null };
      }
      case "project/themes/remove": {
        const name = String(input["name"] ?? "");
        if (themes.size <= 1) return { error: "Cannot remove the last brand" };
        themes.delete(name);
        return { error: null };
      }
      case "project/themes/facets":
        return [
          ...Object.keys(demoPalettes).map((name) => ({ name, kind: "palette" as const })),
          ...Object.keys(demoSpacings).map((name) => ({ name, kind: "spacing" as const })),
        ];
      case "project/brand/get": {
        const brand = String(input["brand"] ?? activeTheme);
        const text = themes.get(brand) ?? [...themes.values()][0] ?? "{}";
        const parsed = JSON.parse(text) as Record<string, unknown>;
        return {
          name: brand,
          definition: { name: brand, description: "In-browser Studio preview brand" },
          layers: {
            "tokens.json": parsed,
          },
          composed: parsed,
          valid: true,
          issues: [],
        };
      }
      case "theme/analyze": {
        const text = String(input["text"] ?? "{}");
        const required = input["required"] as readonly string[] | undefined;
        const modes = input["modes"] as readonly Mode[] | undefined;
        const parsed = parseDocument(text);
        const battery = themeGates(text, {
          ...(required !== undefined ? { required } : {}),
          ...(modes !== undefined ? { modes } : {}),
        });
        return {
          error: parsed.ok ? null : parsed.error,
          issues: [...battery.issues],
          tree: parsed.ok ? parsed.tree : null,
        };
      }
      case "theme/tokens/set": {
        const text = String(input["text"] ?? "{}");
        const parsed = parseTokens(text);
        if (!parsed.ok) return { error: parsed.error, code: null, text: null };
        const res = setToken(
          parsed.tree,
          input["path"] as string[],
          input["value"] as never,
          input["type"] as never,
          input["mode"] as Mode | undefined,
        );
        if (!res.ok) {
          return {
            error: res.path ? `${res.path}: ${res.detail}` : res.detail,
            code: res.code,
            text: null,
          };
        }
        return { error: null, code: null, text: treeToJson(res.tree) };
      }
      case "theme/tokens/remove": {
        const text = String(input["text"] ?? "{}");
        const parsed = parseTokens(text);
        if (!parsed.ok) return { error: parsed.error, code: null, text: null };
        const res = removeToken(parsed.tree, input["path"] as string[]);
        if (!res.ok) return { error: res.detail, code: res.code, text: null };
        return { error: null, code: null, text: treeToJson(res.tree) };
      }
      case "theme/tokens/rename": {
        const text = String(input["text"] ?? "{}");
        const parsed = parseTokens(text);
        if (!parsed.ok) return { error: parsed.error, code: null, text: null };
        const res = renameToken(parsed.tree, input["from"] as string[], input["to"] as string[]);
        if (!res.ok) return { error: res.detail, code: res.code, text: null };
        return { error: null, code: null, text: treeToJson(res.tree) };
      }
      case "preview/css": {
        const name = String(input["name"] ?? activeTheme);
        const text = String(input["text"] ?? "{}");
        try {
          const parsed = parseTokens(text);
          if (!parsed.ok) return { css: "", error: `does not parse: ${parsed.error}` };
          const document = expandExtends(JSON.parse(text) as ThemeDocument);
          const composed = parseTokens(document);
          if (!composed.ok) return { css: "", error: `does not parse: ${composed.error}` };
          const issues = judgeComposedTree(composed.tree);
          if (issues.length > 0) {
            return {
              css: "",
              error: `preview: theme "${name}" is incomplete: ${issues.join("; ")}`,
            };
          }
          const fonts = readFonts(document as Record<string, unknown>);
          const css =
            `@layer theme{${documentDefaults()}${generateThemeCss(
              { [name]: composed.tree },
              {
                rootTheme: name,
                modes: { [name]: themeModes(document as Record<string, unknown>) },
              },
            )}}` + fontFaces({ fonts: fonts.fonts, issues: [] });
          return { css, error: null };
        } catch (error) {
          return {
            css: "",
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }
      case "components/list":
        // Static demo: there is no project build behind these rows. They
        // are marked disconnected so the studio can never pass a stock
        // specimen off as the project's adopted design, and the project
        // scope answers empty — nothing is adopted here.
        if (input["scope"] === "project") return [];
        return Object.values(componentExamples).map((examples) => {
          const component = primitiveContracts[examples.id];
          return {
            kind: "css" as const,
            source: "library" as const,
            origin: "shipped" as const,
            active: false,
            disconnected: true,
            name: examples.id,
            tags: [...(component?.tags ?? [])],
            variants: [...(component?.variants ?? [])],
            reads: [...(component?.reads ?? [])],
            examples: {
              ...(examples.onLoad !== undefined ? { onLoad: examples.onLoad } : {}),
              ...(examples.classes !== undefined ? { classes: [...examples.classes] } : {}),
              note: examples.note,
              rows: [...examples.rows],
            },
          };
        });
      case "components/contract": {
        const name = String(input["name"] ?? "");
        const examples = componentExamples[name.replace(/^(?:component-|spin-)/, "")];
        if (examples === undefined) return { error: `Unknown component: ${name}` };
        const component = primitiveContracts[examples.id];
        return {
          kind: "css" as const,
          source: "library" as const,
          disconnected: true,
          name: examples.id,
          tags: [...(component?.tags ?? [])],
          variants: [...(component?.variants ?? [])],
          reads: [...(component?.reads ?? [])],
          component: [],
          examples: {
            ...(examples.onLoad !== undefined ? { onLoad: examples.onLoad } : {}),
            ...(examples.classes !== undefined ? { classes: [...examples.classes] } : {}),
            note: examples.note,
            rows: [...examples.rows],
          },
        };
      }
      case "components/specimen":
        return {
          css: "",
          mode: "disconnected" as const,
          files: [],
          error: "Static demo: no project build stands behind this specimen.",
        };
      case "findings/list":
        return { groups: [], unreadable: [], files: 24 };
      case "findings/corpus":
        return { repetition: [], order: [] };
      case "icons/collections":
      case "icons/catalog":
      case "icons/saved/list":
      case "fonts/catalog":
        return [];
      case "overlay/set":
        return { ok: true };
      default:
        return null;
    }
  };

  const connect = (): void => {
    if (connected) return;
    const target = getFrame()?.contentWindow;
    if (target === null || target === undefined) return;
    connected = true;
    const channel = new MessageChannel();
    channel.port1.onmessage = (event: MessageEvent<StudioBridgeCall>) => {
      const call = event.data;
      const parsed = JSON.parse(call.body === "" ? "{}" : call.body) as {
        json?: Record<string, unknown>;
      };
      void handleCall(call.path, parsed.json ?? {}).then((json) => {
        channel.port1.postMessage({ id: call.id, response: { json } });
      });
    };
    target.postMessage({ type: "spin-bridge-init" }, window.location.origin, [channel.port2]);
  };

  const onMessage = (event: MessageEvent): void => {
    if (typeof window !== "undefined" && event.origin !== window.location.origin) {
      return;
    }
    const data = event.data as { type?: string } | null;
    if (data?.type !== "spin-bridge-ready") return;
    connect();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("message", onMessage);
  }

  return {
    onLoad: () => {
      connected = false;
      connect();
    },
    dispose: () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("message", onMessage);
      }
    },
  };
}
