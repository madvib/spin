import { A } from "@solidjs/router";
import { theme } from "@spinjs/kit";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { icon } from "minimal-ui/icons";
import { button } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { onCleanup, type JSX } from "solid-js";
import { attachStudioSandbox } from "../shell/studio-sandbox.ts";

export default function Studio(): JSX.Element {
  let frame: HTMLIFrameElement | undefined;
  const sandbox = attachStudioSandbox(() => frame, theme);
  onCleanup(() => sandbox.dispose());

  return (
    <main class={ui({ display: "flex", flexDirection: "column", height: "full", minHeight: 0 })}>
      <div class={ui({
        display: "flex",
        alignItems: "center",
        justifyContent: "between",
        gap: tokens.spacing[2],
        paddingInline: tokens.spacing[3],
        paddingBlock: tokens.spacing[1],
        borderBottomWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        textStyle: "caption",
        color: tokens.color.text_muted,
      })}>
        <A href="/" class={cx(button({ tone: "bare", size: "xs" }), ui({ textDecorationLine: "none" }))}>
          <span class={icon("house", { size: "sm" })} aria-hidden="true" />
          Back to Spin
        </A>
        <span>Sample project · Reload to reset</span>
      </div>
      <iframe
        ref={frame}
        onLoad={sandbox.onLoad}
        title="Spin Studio sample project"
        src={`${import.meta.env.BASE_URL}__spin/studio/`}
        class={ui({ width: "full", flex: 1, minHeight: 0, borderWidth: 0 })}
      />
    </main>
  );
}
