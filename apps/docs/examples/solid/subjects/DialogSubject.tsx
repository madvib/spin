// A native dialog element skinned by generated primitives over brand tokens.
// Open/close is the platform; the styling and colors come from Spin.
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, dialog, fieldset } from "minimal-ui/primitives";

export function DialogSubject() {
  let dialogEl: HTMLDialogElement | undefined;
  return (
    <fieldset class={fieldset()}>
      <legend>Release to production</legend>
      <p class={ui({ color: tokens.color.text_muted })}>
        Native dialog styled by Spin tokens; Escape or Cancel closes it.
      </p>
      <button
        class={button({ tone: "primary" })}
        type="button"
        onClick={() => dialogEl?.showModal()}
      >
        Open dialog
      </button>
      <dialog class={dialog({}).root} ref={(el) => (dialogEl = el)}>
        <header>
          <h2>Confirm deployment</h2>
        </header>
        <p class={dialog().description}>Promote build 2.4.0 to all production regions?</p>
        <footer>
          <button class={button({ tone: "ghost" })} onClick={() => dialogEl?.close()}>
            Cancel
          </button>
          <button class={button({ tone: "primary" })} onClick={() => dialogEl?.close()}>
            Deploy now
          </button>
        </footer>
      </dialog>
    </fieldset>
  );
}
