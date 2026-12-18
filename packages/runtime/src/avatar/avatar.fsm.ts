/** Avatar machine: load/error signals from the image node decide the face; last signal wins. */

import { createMachine, type Machine } from "@spinjs/spin/machines";
import type { AvatarArgs, AvatarContext, AvatarState } from "./avatar.state.ts";
import { initial } from "./avatar.state.ts";
import type { AvatarEvents } from "./avatar.events.ts";
import { setSrc } from "./avatar.transitions.ts";

export function avatarMachine(
  args: AvatarArgs = {},
  authored: (name: string) => boolean = () => false,
): Machine<AvatarContext, AvatarEvents, AvatarState> {
  return createMachine<AvatarContext, AvatarEvents, AvatarState>({
    id: "avatar",
    initial: "loading",
    context: initial(args, authored),
    fields: {
      src: { event: "SRC.CHANGE" },
      label: {},
      fallback: {},
    },
    on: {
      "SRC.CHANGE": { target: "loading", assign: setSrc },
      "IMG.UNMOUNT": { target: "error" },
      "SET_SRC": { target: "loading", assign: setSrc },
    },
    states: {
      loading: {
        on: {
          "IMG.LOADED": { target: "loaded" },
          "IMG.ERROR": { target: "error" },
        },
      },
      error: {
        on: {
          "IMG.LOADED": { target: "loaded" },
        },
      },
      loaded: {
        on: {
          "IMG.ERROR": { target: "error" },
        },
      },
    },
  });
}
