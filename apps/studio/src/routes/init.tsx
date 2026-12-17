import { A } from "@solidjs/router";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

const PAGE = ui({
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  overflowY: "auto",
  backgroundColor: tokens.color.surface,
  color: tokens.color.text,
  padding: { base: tokens.spacing[4], sm: tokens.spacing[6] },
});
const COLUMN = ui({
  marginInline: "auto",
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[3],
  maxWidth: rem(84),
});
const MUTED = ui({ color: tokens.color.text_muted });
const CODE = ui({
  borderRadius: tokens.radius.md,
  backgroundColor: tokens.color.surface_sunken,
  color: tokens.color.text,
  padding: tokens.spacing[3],
  textStyle: "code",
  margin: 0,
});

export default function InitPage() {
  return (
    <main class={PAGE}>
      <div class={COLUMN}>
        <h1>Set up your design system</h1>
        <p class={MUTED}>
          Setup runs as a local session brokered by the launcher. Run this in the project directory,
          then open the link it prints.
        </p>
        <pre class={CODE}>spin init</pre>
        <p class={MUTED}>
          The session inspects the project, previews the actual design, and shows every proposed file
          before anything is written.
        </p>
        <div>
          <A href="/" class={button({ tone: "secondary" })}>
            Back to Studio
          </A>
        </div>
      </div>
    </main>
  );
}
