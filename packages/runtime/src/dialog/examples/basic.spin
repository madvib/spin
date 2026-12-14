<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, dialog as dialogPrimitive } from "@spinjs/runtime/primitives";
import { dialog } from "@spinjs/runtime/dialog";

const ctl = dialog();
</script>

<button {...ctl.Trigger({ base: button({ tone: "danger" }) })}>Delete address</button>

<dialog {...ctl.Content({ base: dialogPrimitive().root })}>
  <div class={dialogPrimitive().header}>
    <h2 {...ctl.Title({ base: dialogPrimitive().title })}>Delete this address?</h2>
    <span class={dialogPrimitive().action}><button {...ctl.Close({ base: button({ tone: "ghost", size: "icon" }) })}><span aria-hidden="true" class={icon("close")}></span></button></span>
  </div>
  <div class={dialogPrimitive().content}>
    <p class={dialogPrimitive().description}>This permanently removes the address from every saved checkout. There is no undo.</p>
  </div>
  <form method="dialog" class={dialogPrimitive().footer}>
    <button type="submit" value="cancel" class={button({ tone: "secondary" })}>Cancel</button>
    <button type="submit" value="delete" class={button({ tone: "danger" })}>Delete</button>
  </form>
</dialog>
