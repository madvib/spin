/**
 * Icon catalogue and saved icons over RPC. `catalog` carries names only;
 * `body` answers one glyph on demand; a name in no collection draws
 * `null`, never a throw. Saved-icon logic lives in `@spinjs/project`.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import {
  IconAttributionSchema,
  ProjectIconSchema,
  ThemeNameSchema,
} from "../project/index.ts";
import carbonInfo from "@iconify-json/carbon/info.json" with { type: "json" };
import carbonSet from "@iconify-json/carbon/icons.json" with { type: "json" };
import lucideInfo from "@iconify-json/lucide/info.json" with { type: "json" };
import lucideSet from "@iconify-json/lucide/icons.json" with { type: "json" };
import materialSymbolsInfo from "@iconify-json/material-symbols/info.json" with {
  type: "json",
};
import materialSymbolsSet from "@iconify-json/material-symbols/icons.json" with {
  type: "json",
};
import phInfo from "@iconify-json/ph/info.json" with { type: "json" };
import phSet from "@iconify-json/ph/icons.json" with { type: "json" };
import tablerInfo from "@iconify-json/tabler/info.json" with { type: "json" };
import tablerSet from "@iconify-json/tabler/icons.json" with { type: "json" };
import { projectService } from "../project/index.ts";
import { rootFor } from "./project-procedures.ts";

/** One glyph: the markup, and the box the markup was drawn in. */
export interface IconBody {
  body: string;
  width: number;
  height: number;
}

/** One catalogue row: a collection, and a name inside it. */
interface IconName {
  collection: string;
  name: string;
}

/** The part of an iconify collection the studio reads. */
interface IconifyGlyph {
  body?: string;
  width?: number;
  height?: number;
  /** A hidden glyph exists but is not offered; iconify keeps it out of the list. */
  hidden?: boolean;
  /** An alias draws its parent, with whatever fields it restates on top. */
  parent?: string;
}

/** The part of an iconify collection file the studio reads. */
interface IconifySet extends IconifyGlyph {
  readonly prefix: string;
  readonly icons: Record<string, IconifyGlyph>;
  readonly aliases: Record<string, IconifyGlyph>;
}

/** The part of an iconify collection's info file the studio reads. */
interface IconifyInfo {
  readonly prefix?: string;
  readonly name?: string;
  readonly author?: { readonly name?: string; readonly url?: string };
  readonly license?: { readonly title?: string; readonly spdx?: string };
}

/** Installed collections and their info files, in picker order. */
const INSTALLED: readonly IconifySet[] = [
  lucideSet,
  materialSymbolsSet,
  tablerSet,
  carbonSet,
  phSet,
].map((set) => set as unknown as IconifySet);

const INSTALLED_INFO: readonly IconifyInfo[] = [
  lucideInfo,
  materialSymbolsInfo,
  tablerInfo,
  carbonInfo,
  phInfo,
].map((info) => info as unknown as IconifyInfo);

/** A collection, as the studio sees it: every offered name, and each glyph. */
interface Collection {
  readonly prefix: string;
  readonly names: readonly string[];
  readonly glyphs: ReadonlyMap<string, IconBody>;
  /** The collection's own name, as iconify states it. */
  readonly title: string;
  /** Who made it. */
  readonly author: string | null;
  /** The licence it is under. */
  readonly license: string | null;
}

/**
 * Collections built once per host; aliases merged with their parent here,
 * so `body` for an alias is a map hit.
 */
let cached: readonly Collection[] | undefined;

/** Installed set prefixes, for validation. */
export function installedIconSets(): readonly string[] {
  return collections().map((collection) => collection.prefix);
}

/** Glyph markup for an installed set, or undefined when either is unknown. */
export function iconGlyph(set: string, name: string): IconBody | undefined {
  return collections().find((collection) => collection.prefix === set)?.glyphs.get(name);
}

function collections(): readonly Collection[] {
  if (cached !== undefined) return cached;
  cached = INSTALLED.map(buildCollection).filter(
    (collection): collection is Collection => collection !== undefined,
  );
  return cached;
}

/** One collection: its name, its offered names, and what each one draws. */
function buildCollection(set: IconifySet): Collection | undefined {
  if (typeof set.prefix !== "string" || set.icons === undefined) {
    return undefined;
  }
  const glyphs = new Map<string, IconBody>();
  const names: string[] = [];
  for (const [name, icon] of Object.entries(set.icons)) {
    if (icon.hidden === true) continue;
    const glyph = dimension(icon, set);
    if (glyph === undefined) continue;
    glyphs.set(name, glyph);
    names.push(name);
  }
  for (const [name, alias] of Object.entries(set.aliases ?? {})) {
    if (alias.hidden === true) continue;
    const parent = alias.parent !== undefined
      ? set.icons[alias.parent]
      : undefined;
    if (parent === undefined || parent.hidden === true) continue;
    const glyph = dimension({
      body: alias.body ?? parent.body,
      width: alias.width ?? parent.width,
      height: alias.height ?? parent.height,
    }, set);
    if (glyph === undefined) continue;
    glyphs.set(name, glyph);
    names.push(name);
  }
  names.sort();
  const info = INSTALLED_INFO.find((entry) => entry.prefix === set.prefix);
  return {
    prefix: set.prefix,
    names,
    glyphs,
    title: info?.name ?? set.prefix,
    author: info?.author?.name ?? null,
    license: info?.license?.title ?? null,
  };
}

/** Iconify's fallback box size when neither glyph nor set states one. */
const DEFAULT_GLYPH_SIZE = 16;

/** A glyph's box: its own size, then the collection's, then the default. */
function dimension(
  glyph: IconifyGlyph,
  set: IconifySet,
): IconBody | undefined {
  if (glyph.body === undefined) return undefined;
  return {
    body: glyph.body,
    width: glyph.width ?? set.width ?? DEFAULT_GLYPH_SIZE,
    height: glyph.height ?? set.height ?? DEFAULT_GLYPH_SIZE,
  };
}
const ProjectInput = v.object({
  root: v.optional(v.string()),
});

/** An unknown thrown value as a wire `error` string. */
const errorText = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

const NO_ATTRIBUTION: v.InferOutput<typeof IconAttributionSchema> = {
  collection: null,
  author: null,
  license: null,
};

export const iconsContract = oc.tag("icons").router({
  icons: {
    catalog: oc
      .input(v.object({}))
      .output(v.array(v.object({
        collection: v.string(),
        name: v.string(),
      })))
      .route({
        method: "POST",
        path: "/icons/catalog",
        summary: "Every glyph name in the installed collections",
      }),
    body: oc
      .input(v.object({
        collection: v.string(),
        name: v.string(),
      }))
      .output(v.nullable(v.object({
        body: v.string(),
        width: v.number(),
        height: v.number(),
      })))
      .route({
        method: "POST",
        path: "/icons/body",
        summary: "One glyph's inline SVG body, at its own size",
      }),
    collections: oc
      .input(v.object({}))
      .output(v.array(v.object({
        prefix: v.string(),
        name: v.string(),
        author: v.nullable(v.string()),
        license: v.nullable(v.string()),
      })))
      .route({
        method: "POST",
        path: "/icons/collections",
        summary:
          "The installed collections, with who made them and under what licence",
      }),
    saved: {
      list: oc
        .input(ProjectInput)
        .output(v.array(ProjectIconSchema))
        .route({
          method: "GET",
          path: "/icons/saved/list",
          summary: "The icons the project has saved, with their attribution",
        }),
      read: oc
        .input(v.object({ name: ThemeNameSchema, root: v.optional(v.string()) }))
        .output(v.object({ icon: v.nullable(ProjectIconSchema) }))
        .route({
          method: "GET",
          path: "/icons/saved/read",
          summary: "Read one saved icon, markup and attribution",
        }),
      save: oc
        .input(v.object({
          name: ThemeNameSchema,
          markup: v.string(),
          attribution: v.optional(IconAttributionSchema),
          root: v.optional(v.string()),
        }))
        .output(v.object({ error: v.nullable(v.string()) }))
        .route({
          method: "POST",
          path: "/icons/saved/save",
          summary: "Save one icon into the project's library",
        }),
      remove: oc
        .input(v.object({ name: ThemeNameSchema, root: v.optional(v.string()) }))
        .output(v.object({ error: v.nullable(v.string()) }))
        .route({
          method: "POST",
          path: "/icons/saved/remove",
          summary: "Remove one saved icon from the project's library",
        }),
    },
  },
});

const os = implement(iconsContract);

export const iconsRouter = os.router({
  icons: {
    catalog: os.icons.catalog.handler(() => {
      const rows: IconName[] = [];
      for (const collection of collections()) {
        for (const name of collection.names) {
          rows.push({ collection: collection.prefix, name });
        }
      }
      return rows;
    }),
    body: os.icons.body.handler(({ input }) => {
      const glyph = iconGlyph(input.collection, input.name);
      if (glyph === undefined) return null;
      return {
        body: glyph.body,
        width: glyph.width,
        height: glyph.height,
      };
    }),
    collections: os.icons.collections.handler(() =>
      collections().map((collection) => ({
        prefix: collection.prefix,
        name: collection.title,
        author: collection.author,
        license: collection.license,
      }))
    ),
    saved: {
      list: os.icons.saved.list.handler(({ input }) =>
        projectService.icons.list(rootFor(input))
      ),
      read: os.icons.saved.read.handler(({ input }) =>
        projectService.icons.read(rootFor(input), input.name)
      ),
      save: os.icons.saved.save.handler(async ({ input }) => {
        try {
          return await projectService.icons.write(rootFor(input), input.name, {
            markup: input.markup,
            attribution: input.attribution ?? NO_ATTRIBUTION,
          });
        } catch (err) {
          return { error: errorText(err) };
        }
      }),
      remove: os.icons.saved.remove.handler(async ({ input }) => {
        try {
          return await projectService.icons.remove(rootFor(input), input.name);
        } catch (err) {
          return { error: errorText(err) };
        }
      }),
    },
  },
});
