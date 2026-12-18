<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, dialog as dialogPrimitive } from "@spinjs/spin/primitives";
import { dialog } from "@spinjs/spin/machines";

const d = dialog();
</script>

<button {...d.Trigger({ base: button({ tone: "danger" }) })}>Delete address</button>

<dialog {...d.Content({ base: dialogPrimitive().root })}>
  <div class={dialogPrimitive().header}>
    <h2 {...d.Title({ base: dialogPrimitive().title })}>Delete this address?</h2>
    <span class={dialogPrimitive().action}><button {...d.Close({ base: button({ tone: "ghost", size: "icon" }) })}><span aria-hidden="true" class={icon("close")}></span></button></span>
  </div>
  <div class={dialogPrimitive().content}>
    <p class={dialogPrimitive().description}>This permanently removes the address from every saved checkout. There is no undo.</p>
  </div>
  <form method="dialog" class={dialogPrimitive().footer}>
    <button type="submit" value="cancel" class={button({ tone: "secondary" })}>Cancel</button>
    <button type="submit" value="delete" class={button({ tone: "danger" })}>Delete</button>
  </form>
</dialog>
