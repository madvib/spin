/**
 * The spin MCP server: a thin client over the daemon's RPC.
 *
 * The default surface is three authoring tools (`component`, `icon`,
 * `utility`) plus read-only resources (`spin://project`, `spin://themes/{name}`).
 * When Studio is active on the daemon, `brand_draft` is also registered so
 * agents can stage in-memory brand drafts for Studio review without touching disk.
 */

import { createRequire } from "node:module";
import { z } from "zod";
import type { SpinClient } from "../api/index.ts";
import {
  mergeThemeDocuments,
  seedPalette,
  type ThemeDocument,
} from "@spinjs/theme";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";

/** What every tool answers with: text content, and whether it failed. */
interface ToolResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
  /** The protocol's `Result` carries an index signature; so does this. */
  [x: string]: unknown;
}

/** A tool's successful answer: the value, as JSON. */
function json(value: unknown): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
  };
}

/** A tool refusal: a sentence, plus whatever a caller branches on. */
function failed(error: string, data: Record<string, unknown> = {}): ToolResult {
  return {
    content: [{
      type: "text",
      text: JSON.stringify({ error, ...data }, null, 2),
    }],
    isError: true,
  };
}

/** Build the MCP server bound to one daemon. */
export function buildSpinMcpServer(
  client: SpinClient,
  options?: { studioActive?: boolean },
): McpServer {
  // The published version rides the package manifest, never a literal: the
  // server answers with the version of the `@spinjs/dev` that built it.
  // `createRequire` resolves through the workspace member in this checkout
  // and through the published package root once bundled into `dist/`.
  const manifest = createRequire(import.meta.url)("@spinjs/dev/package.json") as {
    version?: unknown;
  };
  const version = typeof manifest.version === "string" ? manifest.version : "0.0.0";
  const server = new McpServer({ name: "spin", version });

  const theme = z.string().describe("Theme name, e.g. 'default'.");

  // Components and the utility surface.

  server.registerTool(
    "component",
    {
      title: "Components: primitives and machines",
      description:
        "The component libraries: CSS primitives (tags, variants, token reads, component tokens, example markup) and machine components (statechart-driven elements with typed bridges, example markup, and copy-to-project). List both, read one component's contract, list a machine's examples, copy a machine example or CSS primitive into the project, and diff or update a copied CSS primitive.",
      inputSchema: {
        action: z.enum(["list", "contract", "examples", "copy", "primitive_diff", "primitive_update"]).describe(
          "What to return.",
        ),
        kind: z.enum(["spin", "css"]).optional().describe("copy: a machine example ('spin', default) or a shipped CSS primitive ('css')."),
        name: z
          .string()
          .optional()
          .describe(
            "contract/examples/copy/primitive_diff/primitive_update: a component name, e.g. 'button' or 'tree-view'.",
          ),
        example: z
          .string()
          .optional()
          .describe("copy: the example name, e.g. 'basic'."),
        root: z
          .string()
          .optional()
          .describe(
            "copy: the project root to write into (defaults to the daemon root).",
          ),
      },
    },
    async ({ action, name, example, root, kind }) => {
      if (action === "list") {
        const listed = await client.components.list({});
        return json(
          listed.map((entry) => ({
            name: entry.name,
            kind: entry.kind,
            ...("source" in entry ? { source: entry.source } : {}),
            ...(entry.kind === "css"
              ? {
                  ...("origin" in entry && entry.origin !== undefined ? { origin: entry.origin } : {}),
                  ...("file" in entry && entry.file !== undefined ? { file: entry.file } : {}),
                  ...("active" in entry && entry.active !== undefined ? { active: entry.active } : {}),
                  ...("updateAvailable" in entry && entry.updateAvailable !== undefined
                    ? { updateAvailable: entry.updateAvailable }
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
        const bare = name.replace(/^(?:component-|spin-)/, "");
        const ex = await client.components.examples({ name: bare });
        return json({ name: bare, examples: ex.examples });
      }
      if (action === "copy") {
        if (name === undefined) return failed("copy needs a component name");
        const bare = name.replace(/^(?:component-|spin-)/, "");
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
      if (action === "primitive_diff") {
        if (name === undefined) return failed("primitive_diff needs a component name");
        const bare = name.replace(/^(?:component-|spin-)/, "");
        const diff = await client.components.primitiveDiff({
          name: bare,
          ...(root !== undefined ? { root } : {}),
        });
        if (diff.error !== null) return failed(diff.error);
        return json(diff);
      }
      if (action === "primitive_update") {
        if (name === undefined) return failed("primitive_update needs a component name");
        const bare = name.replace(/^(?:component-|spin-)/, "");
        const updated = await client.components.updatePrimitive({
          name: bare,
          ...(root !== undefined ? { root } : {}),
        });
        if (updated.error !== null) return failed(updated.error);
        return json(updated);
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
      title: "Utility classes",
      description:
        "The utility classes a theme can produce, grouped by reader intent (colors, spacing, typography, …) with each section's purpose.",
      inputSchema: { theme },
    },
    async ({ theme }) => {
      const read = await client.project.themes.read({ name: theme });
      if (read.text === null) {
        return failed(`no theme named "${theme}" in this project`);
      }
      const organized = await client.preset.organization({ text: read.text });
      if (organized.error !== null) return failed(organized.error);
      return json({ sections: organized.sections });
    },
  );

  // Icons: the installed catalogues.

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
          .describe(
            "search: one collection prefix; body: the glyph's, e.g. 'lucide'.",
          ),
        name: z
          .string()
          .optional()
          .describe("body: the glyph name, e.g. 'layout-dashboard'."),
        limit: z
          .number()
          .int()
          .positive()
          .max(200)
          .optional()
          .describe("search: rows to return (default 40)."),
      },
    },
    async ({ action, query, collection, name, limit }) => {
      if (action === "search") {
        const needle = query?.trim().toLowerCase() ?? "";
        const rows = (await client.icons.catalog({}))
          .filter((row) =>
            collection === undefined || row.collection === collection
          )
          .filter((row) =>
            needle === "" || row.name.toLowerCase().includes(needle)
          );
        return json({
          matching: rows.length,
          icons: rows.slice(0, limit ?? 40),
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

  if (options?.studioActive === true) {
    server.registerTool(
      "brand_draft",
      {
        title: "Stage a brand draft in Studio",
        description:
          "Stage proposed brand token, palette, or typography changes into Studio's in-memory overlay without writing to disk. Only available while Studio is active.",
        inputSchema: {
          brand: z.string().describe("The brand or theme name to stage a draft for."),
          tokensJson: z
            .string()
            .optional()
            .describe("Complete DTCG JSON document text to stage."),
          palette: z
            .object({
              primary: z.string().describe("Primary color seed (hex/oklch)."),
              neutral: z
                .string()
                .optional()
                .describe("Optional neutral ramp seed."),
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
        const status = await client.overlay.status({});
        if (!status.studioActive) {
          return failed(
            "Studio is not active; start Studio to stage brand drafts.",
          );
        }

        let nextText = tokensJson;
        if (nextText === undefined) {
          const currentOverlay = await client.overlay.get({});
          const overlaid = currentOverlay.themes[brand];
          let baseText: string | null = overlaid !== undefined
            ? JSON.stringify(overlaid, null, 2)
            : null;
          if (baseText === null) {
            const read = await client.project.themes.read({ name: brand });
            baseText = read.text;
          }
          if (baseText === null) {
            return failed(`no theme named "${brand}" in this project`);
          }

          let workingDoc = JSON.parse(baseText) as ThemeDocument & {
            $extends?: string;
            modes?: string[];
          };

          if (palette !== undefined) {
            const language = typeof workingDoc.$extends === "string"
              ? workingDoc.$extends
              : "editorial";
            const seeded = seedPalette(language, {
              primary: palette.primary,
              ...(palette.neutral === undefined
                ? {}
                : { neutral: palette.neutral }),
            });
            if (seeded.layer === undefined) {
              return failed(seeded.issues.join("; "));
            }
            workingDoc = mergeThemeDocuments(
              workingDoc,
              seeded.layer,
            ) as ThemeDocument & { $extends?: string; modes?: string[] };
          }

          if (type !== undefined) {
            const family: Record<string, { $type: "fontFamily"; $value: string }> = {};
            if (type.display !== undefined) {
              family.display = { $type: "fontFamily", $value: type.display };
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
              } as ThemeDocument) as ThemeDocument & {
                $extends?: string;
                modes?: string[];
              };
            }
          }

          nextText = JSON.stringify(workingDoc, null, 2);
        }

        const analysis = await client.theme.analyze({ text: nextText });
        if (analysis.error !== null) return failed(analysis.error);

        const currentOverlay = await client.overlay.get({});
        await client.overlay.set({
          themes: {
            ...currentOverlay.themes,
            [brand]: JSON.parse(nextText) as ThemeDocument,
          },
        });
        const after = await client.overlay.status({});
        return json({
          drafted: true,
          brand,
          dirty: after.dirty,
          issues: analysis.issues,
          message:
            "Draft staged in Studio; approve and save in Studio to write to disk.",
        });
      },
    );
  }

  server.registerResource(
    "project",
    "spin://project",
    {
      title: "The project",
      description:
        "The project this daemon serves: root, spin/ and uno config presence, theme files.",
      mimeType: "application/json",
    },
    async (uri) => {
      const report = await client.project.current({});
      return {
        contents: [{ uri: uri.href, text: JSON.stringify(report, null, 2) }],
      };
    },
  );

  server.registerResource(
    "theme",
    new ResourceTemplate("spin://themes/{name}", {
      list: async () => {
        const themes = await client.project.themes.list({});
        return {
          resources: themes.map((entry) => ({
            uri: `spin://themes/${entry.name}`,
            name: entry.name,
            mimeType: "application/json",
          })),
        };
      },
    }),
    {
      title: "A theme document",
      description: "One theme, as DTCG JSON text.",
      mimeType: "application/json",
    },
    async (uri, { name }) => {
      const themeName = String(name);
      const read = await client.project.themes.read({ name: themeName });
      if (read.text === null) {
        throw new Error(`no theme named "${themeName}" in this project`);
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
        action: z.enum(["list", "create", "resolve", "reopen"]).describe(
          "Action to perform on the local issues inbox.",
        ),
        id: z.string().optional().describe("Issue id for resolve/reopen."),
        title: z.string().optional().describe("Optional title for create."),
        route: z.string().optional().describe("Route URL for create, e.g. '/login'."),
        annotations: z.array(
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
        ).optional().describe("Element annotations for create."),
      },
    },
    async ({ action, id, title, route, annotations }) => {
      if (action === "list") {
        return json(await client.issues.list({}));
      }
      if (action === "resolve" || action === "reopen") {
        if (!id) return failed(`${action} requires an issue id`);
        const res = action === "resolve"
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
      mimeType: "application/json",
    },
    async (uri) => {
      const res = await client.issues.list({});
      return {
        contents: [{ uri: uri.href, text: JSON.stringify(res, null, 2) }],
      };
    },
  );

  server.registerTool(
    "findings",
    {
      title: "Project findings from the lints",
      description:
        "List, fix, and derive from the advisories the lints report about the project's own source: list findings, apply one fix, read the corpus, order a file's class lists, or declare a shortcut.",
      inputSchema: {
        action: z.enum(["list", "fix", "corpus", "order", "shortcut"]).describe(
          "What to do with the project's findings.",
        ),
        root: z.string().optional().describe("Project root (defaults to the daemon root)."),
        file: z.string().optional().describe("fix/order: the file, as the project spells it."),
        ruleId: z.string().optional().describe("fix: the rule that said the finding."),
        line: z.number().optional().describe("fix: the line the finding was on."),
        column: z.number().optional().describe("fix: the column the finding was on."),
        name: z.string().optional().describe("shortcut: the class name to declare."),
        classes: z.array(z.string()).optional().describe("shortcut: the classes it stands for."),
      },
    },
    async ({ action, root, file, ruleId, line, column, name, classes }) => {
      const target = root !== undefined ? { root } : {};
      if (action === "list") {
        return json(await client.findings.list(target));
      }
      if (action === "corpus") {
        return json(await client.findings.corpus(target));
      }
      if (action === "fix") {
        if (file === undefined || ruleId === undefined || line === undefined || column === undefined) {
          return failed("fix requires file, ruleId, line, and column");
        }
        return json(await client.findings.fix({ file, ruleId, line, column, ...target }));
      }
      if (action === "order") {
        if (file === undefined) return failed("order requires a file");
        return json(await client.findings.order({ file, ...target }));
      }
      if (name === undefined || classes === undefined) {
        return failed("shortcut requires a name and classes");
      }
      return json(await client.findings.shortcut({ name, classes, ...target }));
    },
  );

  server.registerResource(
    "findings",
    "spin://findings",
    {
      title: "Project findings",
      description: "What the lints say about the project's own source.",
      mimeType: "application/json",
    },
    async (uri) => {
      const report = await client.findings.list({});
      return {
        contents: [{ uri: uri.href, text: JSON.stringify(report, null, 2) }],
      };
    },
  );

  return server;
}

/** Build the MCP server, gating Studio-only tools on live Studio presence. */
export async function createSpinMcpServer(
  client: SpinClient,
): Promise<McpServer> {
  const status = await client.overlay
    .status({})
    .catch(() => ({ studioActive: false }));
  return buildSpinMcpServer(client, { studioActive: status.studioActive });
}
