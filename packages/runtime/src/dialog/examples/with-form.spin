<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, dialog as dialogPrimitive, field, label } from "@spinjs/runtime/primitives";
import { ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { dialog } from "@spinjs/runtime/dialog";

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
