<script lang="ts">
import { icon } from "spin/icons";
import { button, dialog as dialogPrimitive, field, label } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { dialog } from "../dialog.controller-def.ts";

const ctl = dialog();
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary" }) })}>Edit address</button>

<dialog {...ctl.Content({ base: dialogPrimitive().root })}>
  <div class={dialogPrimitive().header}>
    <h2 {...ctl.Title({ base: dialogPrimitive().title })}>Edit address</h2>
    <span class={dialogPrimitive().action}><button {...ctl.Close({ base: button({ tone: "ghost", size: "icon" }) })}><span aria-hidden="true" class={icon("close")}></span></button></span>
  </div>
  <form method="dialog">
    <div class={dialogPrimitive().content}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
        <label class={label({})}><span>Street address</span><input type="text" name="street" class={field({})} value="214 Harbor Way" required /></label>
        <label class={label({})}><span>City</span><input type="text" name="city" class={field({})} value="Portland" required /></label>
      </div>
    </div>
    <div class={dialogPrimitive().footer}>
      <button type="submit" value="cancel" formnovalidate class={button({ tone: "secondary" })}>Cancel</button>
      <button type="submit" value="save" class={button({ tone: "primary" })}>Save changes</button>
    </div>
  </form>
</dialog>
