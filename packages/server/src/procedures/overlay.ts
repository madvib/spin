/**
 * Live theme overlay over RPC: writes the process-global cell the
 * stylesheet stage reads, so an edit re-themes the running app.
 * Nothing here touches disk.
 */

import { oc } from "@orpc/contract";
import * as v from "valibot";
import { implement } from "@orpc/server";
import {
  clearOverlay,
  hasOverlay,
  isStudioActive,
  noteStudioHeartbeat,
  OpenStateSchema,
  overlayDirty,
  overlayThemes,
  OverlayStateSchema,
  setOverlay,
  ThemeDocumentsSchema,
} from "../project/index.ts";
import type { ThemeDocument } from "@spinjs/theme";

export const overlayContract = oc.tag("overlay").router({
  overlay: {
    set: oc
      .input(v.object({ themes: ThemeDocumentsSchema }))
      .output(
        v.object({ names: v.array(v.string()), open: v.boolean() }),
      ),
    clear: oc.output(OpenStateSchema),
    get: oc.output(OverlayStateSchema),
    studioPing: oc
      .input(v.object({}))
      .output(v.object({ studioActive: v.boolean() })),
    status: oc
      .input(v.object({}))
      .output(
        v.object({
          studioActive: v.boolean(),
          open: v.boolean(),
          dirty: v.array(v.string()),
        }),
      ),
  },
});

const os = implement(overlayContract);

function studioContextActive(context: unknown): boolean | undefined {
  const supplied = context as { readonly studioActive?: unknown } | undefined;
  if (typeof supplied?.studioActive === "function") {
    return Boolean((supplied.studioActive as () => boolean)());
  }
  return undefined;
}

function studioActive(context: unknown): boolean {
  return studioContextActive(context) ?? isStudioActive();
}

function requireActiveStudio(context: unknown): void {
  if (!studioActive(context)) {
    throw new Error(
      "Studio is not active for this project; open the Studio page before changing the overlay.",
    );
  }
}

export const overlayRouter = os.router({
  overlay: {
    set: os.overlay.set.handler(({ input, context }) => {
      requireActiveStudio(context);
      setOverlay(input.themes as Record<string, ThemeDocument>);
      return { names: Object.keys(overlayThemes()), open: true };
    }),
    clear: os.overlay.clear.handler(({ context }) => {
      requireActiveStudio(context);
      clearOverlay();
      return { open: hasOverlay() };
    }),
    get: os.overlay.get.handler(() => ({
      open: hasOverlay(),
      themes: overlayThemes(),
      dirty: overlayDirty(),
    })),
    studioPing: os.overlay.studioPing.handler(({ context }) => {
      noteStudioHeartbeat();
      return { studioActive: studioActive(context) };
    }),
    status: os.overlay.status.handler(({ context }) => ({
      studioActive: studioActive(context),
      open: hasOverlay(),
      dirty: overlayDirty(),
    })),
  },
});
