/** Error boundary: renders the raw error in the studio theme, with a way out. */
import { ErrorBoundary } from "solid-js";
import type { JSX } from "solid-js";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button, panel } from "studio-ui/primitives";

const actionButtonClass = button({});

function Failure(props: { error: unknown; reset: () => void }) {
  const message = () => (props.error instanceof Error ? props.error.message : String(props.error));
  return (
    <div
      role="alert"
      class={cx(
        panel({}).root,
        ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[4],
          margin: tokens.spacing[4],
          maxWidth: rem(42),
        }),
      )}
    >
      <h1 class={ui({ textStyle: "display" })}>The studio hit an error</h1>
      <p class={ui({ color: tokens.color.text_muted })}>
        The page could not be drawn. The theme being edited is untouched — nothing it holds was
        lost, and the file on disk is as it was.
      </p>
      <pre
        class={ui({
          overflow: "auto",
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.surface_sunken,
          textStyle: "code",
          whiteSpace: "pre-wrap",
        })}
      >
        {message()}
      </pre>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
        <button type="button" class={actionButtonClass} onClick={() => props.reset()}>
          Try again
        </button>
        <button type="button" class={actionButtonClass} onClick={() => location.reload()}>
          Reload the studio
        </button>
      </div>
    </div>
  );
}

/** Wraps the shell content so the failure panel inherits the studio theme. */
export default function StudioError(props: { children: JSX.Element }) {
  return (
    <ErrorBoundary fallback={(error, reset) => <Failure error={error} reset={reset} />}>
      {props.children}
    </ErrorBoundary>
  );
}
