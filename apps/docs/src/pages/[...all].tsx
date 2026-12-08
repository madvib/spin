/**
 * pages/[...all].tsx — the catch-all. Nothing else matches here.
 */
import { A } from "@solidjs/router";
import type { JSX } from "solid-js";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export default function NotFound(): JSX.Element {
  return (
    <main
      class={ui({
        marginInline: "auto",
        maxWidth: tokens.breakpoint.md,
        paddingInline: tokens.spacing[4],
        paddingBlock: tokens.spacing[24],
        textAlign: "center",
      })}
    >
      <p class={ui({ color: tokens.color.text_muted })}>
        This page does not exist.{" "}
        <A href="/" class={ui({ color: tokens.color.primary, textDecorationLine: "underline" })}>
          home
        </A>
      </p>
    </main>
  );
}
