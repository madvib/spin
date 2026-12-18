import {
  coerceAttrValue,
  type ApiOf,
  type ComponentDef,
  defineComponent,
  type ViewFor,
} from "../runtime/index.ts";
import { avatarMachine } from "./avatar.fsm.ts";

export { avatarMachine } from "./avatar.fsm.ts";
import type { AvatarArgs, AvatarContext, AvatarState } from "./avatar.state.ts";
import type { AvatarEvents, AvatarStatus } from "./avatar.events.ts";

export type { AvatarArgs, AvatarState };

type ScopeLike = ViewFor<AvatarContext, AvatarEvents, AvatarState>;

export const def = {
  name: "avatar",
  elementProps: {
    defaultSrc: coerceAttrValue,
    fallback: coerceAttrValue,
    label: coerceAttrValue,
    src: coerceAttrValue,
  },
  machine: (args: AvatarArgs, authored) => avatarMachine(args, authored),
  start: "loading",
  parts: {
    root: {},
    image: {
      variants: (scope: ScopeLike) => {
        const loaded = scope.state === "loaded";
        return {
          visible: loaded,
          hidden: !loaded,
        };
      },
      attrs: (scope: ScopeLike) => {
        const src = scope.context.src;
        const loaded = scope.state === "loaded";
        return {
          src: typeof src === "string" && src.length > 0 ? src : undefined,
          alt: scope.context.label,
          "data-state": loaded ? "visible" : "hidden",
          onLoad: () => {
            scope.send({ type: "IMG.LOADED" });
          },
          onError: () => {
            scope.send({ type: "IMG.ERROR" });
          },
          // The observer reports the node's live src, so an outside swap reloads.
          "use:observe": {
            attributes: ["src"],
            onAttributes: (node: Element): void => {
              scope.send({ type: "SRC.CHANGE", src: node.getAttribute("src") ?? "" });
            },
          },
        };
      },
    },
    fallback: {
      variants: (scope: ScopeLike) => {
        const loaded = scope.state === "loaded";
        return {
          hidden: loaded,
          visible: !loaded,
        };
      },
      attrs: (scope: ScopeLike) => {
        const loaded = scope.state === "loaded";
        return {
          role: "img",
          "aria-label": scope.context.label,
          "data-state": loaded ? "hidden" : "visible",
        };
      },
    },
  },
  commands: {
    setSrc: { event: ([src]: [src: string]) => ({ type: "SET_SRC", src }) },
    setLoaded: { event: () => ({ type: "IMG.LOADED" }) },
    setError: { event: () => ({ type: "IMG.ERROR" }) },
  },
  readers: {
    loaded: { read: (_context, state) => state === "loaded" },
    src: { read: (context) => context.src },
    status: {
      read: (_context, state): AvatarStatus =>
        state === "loaded" || state === "error" ? state : "loading",
    },
  },
  events: {
    "status-change": {
      prop: "onStatusChange",
      watch: (_context, state) => [state],
      detail: (watched: readonly unknown[]) => {
        const status = watched[0];
        const known: AvatarStatus =
          status === "loading" || status === "error" || status === "loaded"
            ? status
            : "loading";
        return { status: known };
      },
    },
  },
} satisfies ComponentDef<
  AvatarContext,
  AvatarEvents,
  Record<string, unknown>,
  AvatarArgs,
  AvatarState
>;

export type AvatarApi = ApiOf<typeof def>;
/** Avatar showing an image with a fallback while tracking loading status. Composed of root, image and fallback parts. */
export const avatar = defineComponent(def);
