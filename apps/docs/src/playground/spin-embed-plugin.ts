/**
 * Builds the vendor-neutral `EmbedPluginModule` that adapts Spin's Studio,
 * theme VFS RPC, WebMCP tools, and diagnostics onto `@jibe/editor`'s
 * `EditorPlugin` host seam.
 */
import type { EmbedPluginModule } from "@jibe/embed/sdk";

export interface SpinEmbedPluginOptions {
  readonly studioOrigin: string;
  readonly diagnosticsUrl?: string;
}

const PLUGIN_SOURCE = `
export function createSpinPlugin(config) {
  const studioOrigin = String(config?.studioOrigin ?? "");
  const diagnosticsUrl = typeof config?.diagnosticsUrl === "string" ? config.diagnosticsUrl : "";
  return {
    id: "spin",
    setup(host) {
      const disposers = [];
      let iframe = null;
      let connected = false;
      let studioPort = null;

      const themePath = (name) => \`spin/\${name}/tokens.json\`;

      const writeThemeFile = async (name, text) => {
        const target = themePath(name);
        const files = await host.vfs.list();
        if (files.includes(target)) {
          await host.vfs.write(target, text);
        } else {
          await host.vfs.add(target, text);
        }
        return target;
      };

      const listThemePaths = async () => {
        const files = await host.vfs.list();
        return files.filter((p) => p.startsWith("spin/") && p.endsWith("/tokens.json"));
      };

      const readThemes = async () => {
        const paths = await listThemePaths();
        const out = [];
        for (const path of paths) {
          const text = await host.vfs.read(path);
          if (typeof text === "string") {
            out.push({
              name: path.slice("spin/".length, -"/tokens.json".length),
              text,
              file: path,
            });
          }
        }
        return out;
      };

      const handleStudioRpc = async (path, input) => {
        switch (path) {
          case "project/themes/list":
            return readThemes();
          case "project/themes/read": {
            const name = String(input?.name ?? "");
            const text = await host.vfs.read(themePath(name));
            return { text: typeof text === "string" ? text : null };
          }
          case "project/themes/write": {
            const name = String(input?.name ?? "");
            const text = String(input?.text ?? "");
            await writeThemeFile(name, text);
            return { error: null };
          }
          case "project/current": {
            const themes = await readThemes();
            return {
              root: "/",
              spin: true,
              uno: true,
              wired: true,
              themes: themes.map((t) => t.name),
            };
          }
          case "preview/css":
            return { css: "", error: null };
          case "project/brand/get": {
            const brand = String(input?.brand ?? "playground");
            const tokensText = await host.vfs.read(themePath(brand));
            const brandText = await host.vfs.read(\`spin/\${brand}/brand.json\`);
            let tokens = {};
            let brandDoc = {};
            try { if (typeof tokensText === "string") tokens = JSON.parse(tokensText); } catch {}
            try { if (typeof brandText === "string") brandDoc = JSON.parse(brandText); } catch {}
            return {
              brand,
              valid: true,
              issues: [],
              layers: {
                "tokens.json": tokens,
                "brand.json": brandDoc,
              },
            };
          }
          case "project/brand/list": {
            const themes = await readThemes();
            return themes.map((t) => ({ brand: t.name, valid: true, issues: [] }));
          }
          case "overlay/get":
            return { open: false, themes: {} };
          case "overlay/set":
          case "overlay/studioPing":
            return { ok: true };
          case "overlay/status":
            return { studioActive: true };
          case "issues/list":
            return [];
          case "components/list":
            return [];
          default:
            return null;
        }
      };

      const connectStudio = () => {
        if (connected || !iframe || !iframe.contentWindow) return;
        connected = true;
        const channel = new MessageChannel();
        studioPort = channel.port1;
        channel.port1.onmessage = (event) => {
          const call = event.data;
          let parsed = {};
          try {
            parsed = JSON.parse(!call.body ? "{}" : call.body);
          } catch {}
          void handleStudioRpc(call.path, parsed.json ?? {}).then((json) => {
            channel.port1.postMessage({ id: call.id, response: { json } });
          });
        };
        iframe.contentWindow.postMessage({ type: "spin-bridge-init" }, studioOrigin, [channel.port2]);
      };

      const onWindowMessage = (event) => {
        if (studioOrigin && event.origin !== studioOrigin) return;
        if (event.data?.type === "spin-bridge-ready") {
          connectStudio();
        }
      };
      window.addEventListener("message", onWindowMessage);
      disposers.push(() => window.removeEventListener("message", onWindowMessage));
      disposers.push(() => {
        studioPort?.close();
        studioPort = null;
        iframe = null;
        connected = false;
      });

      disposers.push(
        host.windows.register({
          id: "studio",
          title: "Studio",
          stripLabel: "Studio",
          pinned: true,
          testId: "spin-studio-window",
          tabTestId: "strip-studio-tab",
          defaultRect: { x: 48, y: 48, w: 720, h: 520 },
          render: () => {
            const wrap = document.createElement("div");
            wrap.style.width = "100%";
            wrap.style.height = "100%";
            wrap.style.display = "flex";
            wrap.style.flex = "1";
            wrap.style.minHeight = "0";
            const frame = document.createElement("iframe");
            frame.title = "Spin Studio";
            frame.src = \`\${studioOrigin}/__spin/studio/\`;
            frame.style.width = "100%";
            frame.style.height = "100%";
            frame.style.border = "0";
            frame.style.display = "block";
            frame.style.flex = "1";
            frame.addEventListener("load", () => {
              connected = false;
              connectStudio();
            });
            iframe = frame;
            wrap.append(frame);
            return wrap;
          },
        }),
      );

      disposers.push(
        host.commands.register({
          id: "spin.studio.open",
          title: "Spin: Open Studio",
          run: () => {
            host.windows.setOpen("studio", true);
          },
        }),
      );

      disposers.push(
        host.tools.register([
          {
            name: "spin_list_themes",
            description: "List Spin theme token files in the workspace.",
            inputSchema: { type: "object", properties: {} },
            async execute() {
              const themes = await readThemes();
              return { content: [{ type: "text", text: JSON.stringify(themes.map((t) => ({ name: t.name, file: t.file }))) }] };
            },
          },
          {
            name: "spin_read_theme",
            description: "Read a Spin theme tokens.json file by brand name.",
            inputSchema: {
              type: "object",
              properties: { name: { type: "string" } },
              required: ["name"],
            },
            async execute(args) {
              const name = String(args.name ?? "");
              const text = await host.vfs.read(themePath(name));
              if (typeof text !== "string") {
                return { isError: true, content: [{ type: "text", text: \`Theme "\${name}" not found\` }] };
              }
              return { content: [{ type: "text", text }] };
            },
          },
          {
            name: "spin_write_theme",
            description: "Write a Spin theme tokens.json document by brand name.",
            inputSchema: {
              type: "object",
              properties: { name: { type: "string" }, text: { type: "string" } },
              required: ["name", "text"],
            },
            async execute(args) {
              const name = String(args.name ?? "");
              const text = String(args.text ?? "");
              const target = await writeThemeFile(name, text);
              return { content: [{ type: "text", text: \`Updated \${target}\` }] };
            },
          },
          {
            name: "spin_open_studio",
            description: "Open the Spin Studio window in the editor.",
            inputSchema: { type: "object", properties: {} },
            async execute() {
              host.windows.setOpen("studio", true);
              return { content: [{ type: "text", text: "Opened Spin Studio" }] };
            },
          },
        ]),
      );

      if (diagnosticsUrl) {
        let disposed = false;
        disposers.push(() => { disposed = true; });
        void import(/* @vite-ignore */ diagnosticsUrl).then((mod) => {
          if (disposed || typeof mod?.createWorkspaceDiagnostics !== "function") return;
          const engine = mod.createWorkspaceDiagnostics();
          disposers.push(
            host.diagnostics.registerLintSource({
              name: "spin",
              async diagnose(doc) {
                if (!/\\.(tsx?|jsx?|vue|svelte|html)$/.test(doc.path)) return [];
                const diags = await engine.diagnoseText(doc.path, doc.text);
                return diags.map((d) => ({
                  from: d.from ?? 0,
                  to: d.to ?? 0,
                  severity: d.severity === "error" ? "error" : "warning",
                  message: \`[\${d.rule ?? "spin"}] \${d.message}\`,
                  ...(d.fix ? { actions: [{ name: "Apply Fix", apply: (view) => view.dispatch({ changes: { from: d.fix.from, to: d.fix.to, insert: d.fix.insert } }) }] } : {}),
                }));
              },
            }),
          );
        }).catch(() => {});
      }

      return () => {
        for (let i = disposers.length - 1; i >= 0; i -= 1) {
          try { disposers[i](); } catch {}
        }
      };
    },
  };
}
`;

export function spinEmbedPluginModule(
  options: SpinEmbedPluginOptions,
): EmbedPluginModule {
  return {
    id: "spin-editor-plugin",
    exportName: "createSpinPlugin",
    code: PLUGIN_SOURCE,
    config: {
      studioOrigin: options.studioOrigin,
      ...(options.diagnosticsUrl === undefined
        ? {}
        : { diagnosticsUrl: options.diagnosticsUrl }),
    },
  };
}
