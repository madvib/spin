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
import { collections, iconGlyph, installedIconSets, type IconBody } from "../project/icon-catalog.ts";
import { projectService } from "../project/index.ts";

export { iconGlyph, installedIconSets, type IconBody } from "../project/icon-catalog.ts";
import { rootFor } from "./project-procedures.ts";


/** One catalogue row: a collection, and a name inside it. */
interface IconName {
  collection: string;
  name: string;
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
