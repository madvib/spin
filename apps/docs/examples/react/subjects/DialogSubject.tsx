// A native dialog element skinned by generated primitives over brand tokens.
// Open/close is the platform; the styling and colors come from Spin.
import { useRef } from "react";
import { ui } from "@spinjs/runtime";
import { tokens } from "minimal-ui/tokens";
import { button, dialog, fieldset } from "minimal-ui/primitives";

export function DialogSubject() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <fieldset className={fieldset()}>
      <legend>Release to production</legend>
      <p className={ui({ color: tokens.color.text_muted })}>
        Native dialog styled by Spin tokens; Escape or Cancel closes it.
      </p>
      <button
        className={button({ tone: "primary" })}
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        Open dialog
      </button>
      <dialog className={dialog({}).root} ref={dialogRef}>
        <header>
          <h2>Confirm deployment</h2>
        </header>
        <p className={dialog().description}>Promote build 2.4.0 to all production regions?</p>
        <footer>
          <button className={button({ tone: "ghost" })} onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button className={button({ tone: "primary" })} onClick={() => dialogRef.current?.close()}>
            Deploy now
          </button>
        </footer>
      </dialog>
    </fieldset>
  );
}
