import { ui } from "@spinjs/spin";
import { progress } from "playground-ui/primitives";
import { tokens } from "playground-ui/tokens";

const ready = 34;
const total = 50;

export default function App() {
  return (
    <section
      class={ui({
        display: "grid",
        gap: tokens.spacing[3],
        padding: tokens.spacing[5],
        borderRadius: tokens.radius.lg,
        backgroundColor: tokens.color.surface_raised,
        boxShadow: tokens.shadow.sm,
      })}
    >
      <span class={ui({ textStyle: "overline", color: tokens.color.primary })}>Production</span>
      <h2 class={ui({ textStyle: "title", margin: 0 })}>Checkout API · v2.4.0</h2>
      <progress class={progress()} aria-label="Rollout progress" value={ready} max={total} />
      <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
        {ready} of {total} instances updated
      </span>
    </section>
  );
}
