import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

export function BrandsPanel(props: { readonly close: () => void }) {
  return (
    <section
      aria-label="Brands"
      class={ui({
        position: "fixed",
        inset: 0,
        overflow: "auto",
        backgroundColor: tokens.color.neutral[50],
        padding: tokens.spacing[6],
        pointerEvents: "auto",
        color: tokens.color.text,
      })}
    >
      <h2 class={ui({ textStyle: "title" })}>Brands</h2>
      <button type="button" on:click={() => props.close()}>
        Close
      </button>
    </section>
  );
}
