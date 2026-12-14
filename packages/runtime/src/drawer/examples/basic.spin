<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, checkbox, dialog as dialogPrimitive, radio } from "@spinjs/runtime/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { drawer } from "@spinjs/runtime/drawer";

const ctl = drawer();

const panel = ui({
  position: "fixed",
  insetBlockStart: 0,
  insetBlockEnd: 0,
  insetInlineEnd: 0,
  insetInlineStart: "auto",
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
  gap: tokens.spacing[6],
  overflowY: "auto",
  padding: tokens.spacing[4],
});
const footer = ui({
  display: "flex",
  flexShrink: 0,
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "end",
  gap: tokens.spacing[2],
  padding: tokens.spacing[4],
  borderTopWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
});
const sectionTitle = ui({ textStyle: "label", marginBottom: tokens.spacing[2] });
const option = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], textStyle: "body-sm" });
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary" }) })}>Open filters</button>

<dialog {...ctl.Content({ base: `${dialogPrimitive().root} ${panel}`, open: ui({ display: "flex" }) })}>
  <div class={header}>
    <h2 {...ctl.Title({ base: `${dialogPrimitive().title} ${ui({ flexGrow: 1 })}` })}>Filters</h2>
    <button {...ctl.Close({ base: button({ tone: "ghost", size: "icon" }) })}><span aria-hidden="true" class={icon("close")}></span></button>
  </div>
  <form method="dialog" class={ui({ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 })}>
    <div class={body}>
      <fieldset>
        <legend class={sectionTitle}>Size</legend>
        <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          <label class={option}><input type="checkbox" name="size" value="small" class={checkbox({})} /> Small</label>
          <label class={option}><input type="checkbox" name="size" value="medium" class={checkbox({})} /> Medium</label>
          <label class={option}><input type="checkbox" name="size" value="large" class={checkbox({})} /> Large</label>
        </div>
      </fieldset>
      <fieldset>
        <legend class={sectionTitle}>Color</legend>
        <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          <label class={option}><input type="checkbox" name="color" value="blue" class={checkbox({})} /> Blue</label>
          <label class={option}><input type="checkbox" name="color" value="green" class={checkbox({})} /> Green</label>
          <label class={option}><input type="checkbox" name="color" value="black" class={checkbox({})} /> Black</label>
        </div>
      </fieldset>
      <fieldset>
        <legend class={sectionTitle}>Price</legend>
        <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          <label class={option}><input type="radio" name="price" value="under-50" class={radio({})} /> Under $50</label>
          <label class={option}><input type="radio" name="price" value="50-to-100" class={radio({})} /> $50 to $100</label>
          <label class={option}><input type="radio" name="price" value="over-100" class={radio({})} /> Over $100</label>
        </div>
      </fieldset>
    </div>
    <div class={footer}>
      <button type="reset" class={button({ tone: "secondary" })}>Clear all</button>
      <button type="submit" value="apply" class={button({ tone: "primary" })}>Show results</button>
    </div>
  </form>
</dialog>
