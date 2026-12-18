/** Spin MCP server: a thin client over the daemon's RPC. */

import { createRequire } from "node:module";
import { z } from "zod";
import type { SpinClient } from "../api/index.ts";
import { mergeThemeDocuments, seedPalette, type ThemeDocument } from "@spinjs/theme";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";

/** What every tool answers with: text content, and whether it failed. */
interface ToolResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
  /** The protocol's `Result` carries an index signature; so does this. */
  [x: string]: unknown;
}

/** Server name and JSON MIME type advertised in registrations. */
const SERVER_NAME = "spin";
const JSON_MIME = "application/json";

/** Icon search bounds: schema maxima and the default page size. */
const ICON_MAX = 200;
const ICON_DEFAULT_LIMIT = 40;

/** A theme document being edited, with the fields brand drafts touch. */
type BrandDocument = ThemeDocument & { $extends?: string; modes?: string[] };

/** Pretty JSON text for tool and resource bodies. */
function pretty(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/** The refusal for a theme the project does not hold. */
function noTheme(name: string): string {
  return `no theme named "${name}" in this project`;
}

/** A component name with its `component-`/`spin-` prefix stripped. */
function bareComponentName(name: string): string {
  return name.replace(/^(?:component-|spin-)/, "");
}

/** Resource contents holding JSON text. */
function jsonContents(uri: URL, value: unknown): { contents: Array<{ uri: string; text: string }> } {
  return { contents: [{ uri: uri.href, text: pretty(value) }] };
}

/** A tool's successful answer: the value, as JSON. */
function json(value: unknown): ToolResult {
  return { content: [{ type: "text", text: pretty(value) }] };
}

/** A tool refusal: a sentence, plus whatever a caller branches on. */
function failed(error: string, data: Record<string, unknown> = {}): ToolResult {
  return { content: [{ type: "text", text: pretty({ error, ...data }) }], isError: true };
}

/** A client, or one resolved fresh for each tool request. */
type ClientSource =
  | SpinClient
  | (() => Promise<{ readonly client: SpinClient }>);

/** Build the MCP server bound to one daemon or a per-request client source. */
export function buildSpinMcpServer(source: ClientSource): McpServer {
  const staticClient =
    typeof (source as { readonly components?: unknown }).components !== "undefined";
  const resolveClient = async (): Promise<SpinClient> =>
    staticClient
      ? (source as SpinClient)
      : (await (source as () => Promise<{ readonly client: SpinClient }>)()).client;
  // Version rides the package manifest, never a literal.
  const manifest = createRequire(import.meta.url)("@spinjs/dev/package.json") as {
    version?: unknown;
  };
  const version = typeof manifest.version === "string" ? manifest.version : "0.0.0";
  const server = new McpServer({ name: SERVER_NAME, version });

  const theme = z.string().describe("Theme name, e.g. 'default'.");

  server.registerTool(
    "component",
    {
      title: "Components: primitives and machines",
      description:
        "The component libraries: typed primitives (tags, variants, token reads, component tokens, example markup) and machine components (statechart-driven elements with typed bridges, example markup, and copy-to-project). List both, read one component's contract, list a machine's examples, copy a machine example or primitive definition into the project.",
      inputSchema: {
        action: z
          .enum(["list", "contract", "examples", "copy"])
          .describe("What to return."),
        kind: z
          .enum(["spin", "css"])
          .optional()
          .describe(
            "copy: a machine example ('spin', default) or a shipped primitive definition ('css').",
          ),
        name: z
          .string()
          .optional()
          .describe(
            "contract/examples/copy: a component name, e.g. 'button' or 'tree-view'.",
          ),
        example: z.string().optional().describe("copy: the example name, e.g. 'basic'."),
        root: z
          .string()
          .optional()
          .describe("copy: the project root to write into (defaults to the daemon root)."),
      },
    },
    async ({ action, name, example, root, kind }) => {
      const client = await resolveClient();
      if (action === "list") {
        const listed = await client.components.list({});
        return json(
          listed.map((entry) => ({
            name: entry.name,
            kind: entry.kind,
            ...("source" in entry ? { source: entry.source } : {}),
            ...(entry.kind === "css"
              ? {
                  ...("origin" in entry && entry.origin !== undefined
                    ? { origin: entry.origin }
                    : {}),
                  ...("file" in entry && entry.file !== undefined ? { file: entry.file } : {}),
                  ...("active" in entry && entry.active !== undefined
                    ? { active: entry.active }
                    : {}),
                }
              : {}),
            tags: entry.tags,
            variants: entry.variants,
            reads: entry.reads,
            ...(entry.kind === "spin"
              ? { examples: entry.examples.rows.map((row) => row.stem), manifest: entry.manifest }
              : {}),
          })),
        );
      }
      if (action === "examples") {
        if (name === undefined) {
          return failed("examples needs a component name");
        }
        const bare = bareComponentName(name);
        const ex = await client.components.examples({ name: bare });
        return json({ name: bare, examples: ex.examples });
      }
      if (action === "copy") {
        if (name === undefined) return failed("copy needs a component name");
        const bare = bareComponentName(name);
        const target = root !== undefined ? { root } : {};
        if (kind === "css") {
          const copied = await client.components.copyPrimitive({ name: bare, ...target });
          if (copied.error !== null) return failed(copied.error);
          return json({ file: copied.file, stylesFile: copied.stylesFile });
        }
        const copied = await client.components.copy({
          name: bare,
          ...(example !== undefined ? { example } : {}),
          ...target,
        });
        if (copied.error !== null) return failed(copied.error);
        return json({ file: copied.file, tag: copied.tag });
      }
      if (name === undefined) return failed("contract needs a component name");
      const resolved = await client.components.contract({ name });
      if ("error" in resolved) return failed(resolved.error);
      return json(resolved);
    },
  );

  server.registerTool(
    "utility",
    {
      title: "Style props",
      description:
        "The style props a theme can produce, grouped by reader intent (colors, spacing, typography, …) with each section's purpose, plus the ui() call controls (textStyle, states), valid state keys, and the theme's resolved token values per mode (light, and dark where served). One call replaces reading theme files or built output.",
      inputSchema: { theme },
    },
    async ({ theme }) => {
      const client = await resolveClient();
      const read = await client.project.themes.read({ name: theme });
      if (read.text === null) {
        return failed(noTheme(theme));
      }
      const organized = await client.preset.organization({ text: read.text });
      if (organized.error !== null) return failed(organized.error);
      return json({
        sections: organized.sections,
        controls: organized.controls,
        states: organized.states,
        tokens: organized.tokens,
      });
    },
  );

  server.registerTool(
    "icon",
    {
      title: "Icons",
      description:
        "The installed iconify collections (lucide, material-symbols, tabler, carbon, ph): find glyph names, or fetch one glyph's inline SVG body and its box, for rendering at the theme's icon sizes.",
      inputSchema: {
        action: z.enum(["search", "body"]).describe("What to return."),
        query: z
          .string()
          .optional()
          .describe("search: case-insensitive substring of the glyph name."),
        collection: z
          .string()
          .optional()
          .describe("search: one collection prefix; body: the glyph's, e.g. 'lucide'."),
        name: z.string().optional().describe("body: the glyph name, e.g. 'layout-dashboard'."),
        limit: z
          .number()
          .int()
          .positive()
          .max(ICON_MAX)
          .optional()
          .describe(`search: rows to return (default ${ICON_DEFAULT_LIMIT}).`),
      },
    },
    async ({ action, query, collection, name, limit }) => {
      const client = await resolveClient();
      if (action === "search") {
        const needle = query?.trim().toLowerCase() ?? "";
        const rows = (await client.icons.catalog({}))
          .filter((row) => collection === undefined || row.collection === collection)
          .filter((row) => needle === "" || row.name.toLowerCase().includes(needle));
        return json({
          matching: rows.length,
          icons: rows.slice(0, limit ?? ICON_DEFAULT_LIMIT),
        });
      }
      if (collection === undefined || name === undefined) {
        return failed("body needs a collection and a glyph name");
      }
      const body = await client.icons.body({ collection, name });
      if (body === null) {
        return failed(`no glyph "${name}" in collection "${collection}"`);
      }
      return json(body);
    },
  );

  server.registerTool(
    "brand_draft",
    {
      title: "Stage a brand draft in Studio",
      description:
        "Stage proposed brand token, palette, or typography changes into Studio's in-memory overlay without writing to disk. Requires Studio to be active.",
      inputSchema: {
        brand: z.string().describe("The brand or theme name to stage a draft for."),
        tokensJson: z.string().optional().describe("Complete DTCG JSON document text to stage."),
        palette: z
          .object({
            primary: z.string().describe("Primary color seed (hex/oklch)."),
            neutral: z.string().optional().describe("Optional neutral ramp seed."),
          })
          .optional()
          .describe("Palette seeds to apply onto the current brand document."),
        type: z
          .object({
            display: z.string().optional().describe("Display font family."),
            body: z.string().optional().describe("Body font family."),
            mono: z.string().optional().describe("Monospace font family."),
          })
          .optional()
          .describe("Typography families to apply onto the current brand document."),
      },
    },
    async ({ brand, tokensJson, palette, type }) => {
      const client = await resolveClient();
      const status = await client.overlay.status({});
      if (!status.studioActive) {
        let project = "this project";
        try {
          const current = await client.project.current({});
          if (current.root !== undefined) project = current.root;
        } catch {
          // A dead server still gets the actionable project hint below.
        }
        return failed(
          `Studio is not active for project ${project}. Open Studio in that project with "spin studio" (or open the Studio page served by the Vite plugin), then retry.`,
        );
      }

      let nextText = tokensJson;
      if (nextText === undefined) {
        const currentOverlay = await client.overlay.get({});
        const overlaid = currentOverlay.themes[brand];
        let baseText: string | null =
          overlaid !== undefined ? JSON.stringify(overlaid, null, 2) : null;
        if (baseText === null) {
          const read = await client.project.themes.read({ name: brand });
          baseText = read.text;
        }
        if (baseText === null) {
          return failed(noTheme(brand));
        }

        let workingDoc: BrandDocument;
        try {
          workingDoc = JSON.parse(baseText) as BrandDocument;
        } catch (error) {
          return failed(`theme "${brand}" is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
        }

        if (palette !== undefined) {
          const language =
            typeof workingDoc.$extends === "string" ? workingDoc.$extends : "minimal";
          const seeded = seedPalette(language, {
            primary: palette.primary,
            ...(palette.neutral === undefined ? {} : { neutral: palette.neutral }),
          });
          if (seeded.layer === undefined) {
            return failed(seeded.issues.join("; ") || "palette seeding failed");
          }
          workingDoc = mergeThemeDocuments(workingDoc, seeded.layer) as BrandDocument;
        }

        if (type !== undefined) {
          const family: Record<string, { $type: "fontFamily"; $value: string }> = {};
          if (type.display !== undefined) {
            family.heading = { $type: "fontFamily", $value: type.display };
          }
          if (type.body !== undefined) {
            family.body = { $type: "fontFamily", $value: type.body };
          }
          if (type.mono !== undefined) {
            family.mono = { $type: "fontFamily", $value: type.mono };
          }
          if (Object.keys(family).length > 0) {
            workingDoc = mergeThemeDocuments(workingDoc, {
              font: { family },
            } as ThemeDocument) as BrandDocument;
          }
        }

        nextText = JSON.stringify(workingDoc, null, 2);
      }

      const analysis = await client.theme.analyze({ text: nextText });
      if (analysis.error !== null) return failed(analysis.error);

      let staged: ThemeDocument;
      try {
        staged = JSON.parse(nextText) as ThemeDocument;
      } catch (error) {
        return failed(`staged draft for "${brand}" is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
      }
      const currentOverlay = await client.overlay.get({});
      try {
        await client.overlay.set({
          themes: {
            ...currentOverlay.themes,
            [brand]: staged,
          },
        });
      } catch (error) {
        return failed(
          `Studio disconnected before the draft could be staged: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
      const after = await client.overlay.status({});
      return json({
        drafted: true,
        brand,
        dirty: after.dirty,
        issues: analysis.issues,
        message: "Draft staged in Studio; approve and save in Studio to write to disk.",
      });
    },
  );

  server.registerResource(
    "project",
    "spin://project",
    {
      title: "The project",
      description:
        "The project this daemon serves: root, spin/ and build config presence, theme files.",
      mimeType: JSON_MIME,
    },
    async (uri) => {
      const client = await resolveClient();
      return jsonContents(uri, await client.project.current({}));
    },
  );

  server.registerResource(
    "theme",
    new ResourceTemplate("spin://themes/{name}", {
      list: async () => {
        const client = await resolveClient();
        const themes = await client.project.themes.list({});
        return {
          resources: themes.map((entry) => ({
            uri: `spin://themes/${entry.name}`,
            name: entry.name,
            mimeType: JSON_MIME,
          })),
        };
      },
    }),
    {
      title: "A theme document",
      description: "One theme, as DTCG JSON text.",
      mimeType: JSON_MIME,
    },
    async (uri, { name }) => {
      const client = await resolveClient();
      const themeName = String(name);
      const read = await client.project.themes.read({ name: themeName });
      if (read.text === null) {
        throw new Error(noTheme(themeName));
      }
      return { contents: [{ uri: uri.href, text: read.text }] };
    },
  );

  server.registerTool(
    "issues",
    {
      title: "Annotated UI issues inbox",
      description:
        "List, create, resolve, or reopen annotated UI issues stored in .spin/issues.json.",
      inputSchema: {
        action: z
          .enum(["list", "create", "resolve", "reopen"])
          .describe("Action to perform on the local issues inbox."),
        id: z.string().optional().describe("Issue id for resolve/reopen."),
        title: z.string().optional().describe("Optional title for create."),
        route: z.string().optional().describe("Route URL for create, e.g. '/login'."),
        annotations: z
          .array(
            z.object({
              selector: z.string(),
              boundingBox: z.object({
                x: z.number(),
                y: z.number(),
                width: z.number(),
                height: z.number(),
              }),
              route: z.string(),
              tag: z.string(),
              classes: z.string().optional(),
              component: z.string().optional(),
              comment: z.string(),
            }),
          )
          .optional()
          .describe("Element annotations for create."),
      },
    },
    async ({ action, id, title, route, annotations }) => {
      const client = await resolveClient();
      if (action === "list") {
        return json(await client.issues.list({}));
      }
      if (action === "resolve" || action === "reopen") {
        if (!id) return failed(`${action} requires an issue id`);
        const res =
          action === "resolve"
            ? await client.issues.resolve({ id })
            : await client.issues.reopen({ id });
        if (res.issue === null) return failed(`no issue with id "${id}"`);
        return json(res);
      }
      if (!route || !annotations || annotations.length === 0) {
        return failed("create requires route and at least one annotation");
      }
      return json(await client.issues.create({ title, route, annotations }));
    },
  );

  server.registerResource(
    "issues",
    "spin://issues",
    {
      title: "Annotated UI issues inbox",
      description: "Open and resolved UI annotations stored in .spin/issues.json.",
      mimeType: JSON_MIME,
    },
    async (uri) => {
      const client = await resolveClient();
      return jsonContents(uri, await client.issues.list({}));
    },
  );

  server.registerTool(
    "findings",
    {
      title: "Project findings from the lints",
      description:
        "List and fix the advisories the lints report about the project's own source: list findings or apply one fix.",
      inputSchema: {
        action: z
          .enum(["list", "fix"])
          .describe("What to do with the project's findings."),
        root: z.string().optional().describe("Project root (defaults to the daemon root)."),
        file: z.string().optional().describe("fix: the file, as the project spells it."),
        ruleId: z.string().optional().describe("fix: the rule that said the finding."),
        line: z.number().optional().describe("fix: the line the finding was on."),
        column: z.number().optional().describe("fix: the column the finding was on."),
      },
    },
    async ({ action, root, file, ruleId, line, column }) => {
      const client = await resolveClient();
      const target = root !== undefined ? { root } : {};
      if (action === "list") {
        return json(await client.findings.list(target));
      }
      if (
        file === undefined ||
        ruleId === undefined ||
        line === undefined ||
        column === undefined
      ) {
        return failed("fix requires file, ruleId, line, and column");
      }
      return json(await client.findings.fix({ file, ruleId, line, column, ...target }));
    },
  );

  server.registerResource(
    "findings",
    "spin://findings",
    {
      title: "Project findings",
      description: "What the lints say about the project's own source.",
      mimeType: JSON_MIME,
    },
    async (uri) => {
      const client = await resolveClient();
      return jsonContents(uri, await client.findings.list({}));
    },
  );

  return server;
}

/** Build the MCP server bound to one daemon or a per-request client source. */
export async function createSpinMcpServer(source: ClientSource): Promise<McpServer> {
  return buildSpinMcpServer(source);
}
