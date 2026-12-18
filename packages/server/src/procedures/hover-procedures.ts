/** Hover ranges over RPC: computed live by the project's tsgo server. */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import { isAbsolute, join } from "node:path";
import { hoverRangesFor } from "../lsp/hover-sessions.ts";
import { rootFor } from "./project-procedures.ts";

const HoverRange = v.object({
  start: v.number(),
  end: v.number(),
  text: v.string(),
});

export const hoverContract = oc.tag("hover").router({
  hover: {
    ranges: oc
      .input(
        v.object({
          root: v.optional(v.string()),
          file: v.string(),
          text: v.string(),
        }),
      )
      .output(v.object({ ranges: v.array(HoverRange) }))
      .route({
        method: "POST",
        path: "/hover/ranges",
        summary:
          "Hover ranges for one file's displayed text, from the project's own tsgo server (best effort: empty when unavailable)",
      }),
  },
});

const os = implement(hoverContract);

export const hoverRouter = os.router({
  hover: {
    ranges: os.hover.ranges.handler(async ({ input }) => {
      try {
        const root = rootFor(input);
        const file = isAbsolute(input.file) ? input.file : join(root, input.file);
        const ranges = await hoverRangesFor(root, file, input.text);
        return { ranges: ranges.map((r) => ({ start: r.start, end: r.end, text: r.text })) };
      } catch {
        return { ranges: [] };
      }
    }),
  },
});
