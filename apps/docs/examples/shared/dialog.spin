<script lang="ts">
import { icon } from "playground-ui/icons";
import { button, dialog as dialogPrimitive } from "playground-ui/primitives";
import { dialog } from "@spinjs/spin/machines";

const view = props({
  title: "Delete this workspace?",
  description: "Deployments and settings are removed permanently.",
  trigger: "Delete workspace",
  confirm: "Delete workspace",
});

const dlg = dialog();
</script>

<button {...dlg.Trigger({ base: button({ tone: "danger" }) })}>{view.trigger}</button>

<dialog {...dlg.Content({ base: dialogPrimitive().root })}>
  <div class={dialogPrimitive().header}>
    <h2 {...dlg.Title({ base: dialogPrimitive().title })}>{view.title}</h2>
    <span class={dialogPrimitive().action}><button {...dlg.Close({ base: button({ tone: "ghost", size: "icon" }) })}><span aria-hidden="true" class={icon("close")}></span></button></span>
  </div>
  <div class={dialogPrimitive().content}>
    <p class={dialogPrimitive().description}>{view.description}</p>
  </div>
  <form method="dialog" class={dialogPrimitive().footer}>
    <button type="submit" value="cancel" class={button({ tone: "secondary" })}>Cancel</button>
    <button type="submit" value="confirm" class={button({ tone: "danger" })}>{view.confirm}</button>
  </form>
</dialog>
