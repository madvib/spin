<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, dialog as dialogPrimitive } from "@spinjs/runtime/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { drawer } from "@spinjs/runtime/drawer";

const ctl = drawer();

const panel = ui({
  position: "fixed",
  insetBlockStart: 0,
  insetBlockEnd: 0,
  insetInlineStart: 0,
  insetInlineEnd: "auto",
  margin: 0,
  height: "full",
  maxHeight: "none",
  padding: 0,
  overflowY: "hidden",
  flexDirection: "column",
  borderRadius: tokens.radius.none,
  width: rem(20),
  maxWidth: min(rem(20), sub(vw(100), rem(2))),
});
const header = ui({
  display: "flex",
  flexShrink: 0,
  alignItems: "start",
  gap: tokens.spacing[3],
  padding: tokens.spacing[4],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
const body = ui({
  display: "grid",
  flex: 1,
  minHeight: 0,
  alignContent: "start",
  gap: tokens.spacing[1],
  overflowY: "auto",
  padding: tokens.spacing[3],
});
const link = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
  borderRadius: tokens.radius.md,
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[2],
  textStyle: "body",
  color: tokens.color.text,
  textDecoration: "none",
});
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary" }) })}>Open navigation</button>

<dialog {...ctl.Content({ base: `${dialogPrimitive().root} ${panel}`, open: ui({ display: "flex" }) })}>
  <div class={header}>
    <h2 {...ctl.Title({ base: `${dialogPrimitive().title} ${ui({ flexGrow: 1 })}` })}>Navigation</h2>
    <button {...ctl.Close({ base: button({ tone: "ghost", size: "icon" }) })}><span aria-hidden="true" class={icon("close")}></span></button>
  </div>
  <nav class={body} aria-label="Primary">
    <a href="#" class={link}><span>Home</span><span aria-hidden="true" class={icon("chevron-right", { size: "sm" })}></span></a>
    <a href="#" class={link}><span>Shop by category</span><span aria-hidden="true" class={icon("chevron-right", { size: "sm" })}></span></a>
    <a href="#" class={link}><span>Orders</span><span aria-hidden="true" class={icon("chevron-right", { size: "sm" })}></span></a>
    <a href="#" class={link}><span>Account</span><span aria-hidden="true" class={icon("chevron-right", { size: "sm" })}></span></a>
    <a href="#" class={link}><span>Help</span><span aria-hidden="true" class={icon("chevron-right", { size: "sm" })}></span></a>
  </nav>
</dialog>
