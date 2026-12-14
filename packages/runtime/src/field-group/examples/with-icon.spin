<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field, fieldGroup as fieldGroupPrimitive } from "@spinjs/runtime/primitives";
import { fieldGroup } from "@spinjs/runtime/field-group";

const ctl = fieldGroup();
</script>

<div {...ctl.Root({ base: fieldGroupPrimitive().root })}>
  <label {...ctl.Label({ base: fieldGroupPrimitive().label })}>Email address</label>
  <div class={fieldGroupPrimitive().control}>
    <span {...ctl.Icon({ base: fieldGroupPrimitive().icon })}><i class={icon("mail")} aria-hidden="true"></i></span>
    <input {...ctl.Control({ base: field({}) })} type="email" placeholder="you@example.com" />
    <span {...ctl.Action({ base: fieldGroupPrimitive().action })}><button type="button" class={button({ tone: "ghost", size: "sm" })} aria-label="Check address"><i class={icon("check")} aria-hidden="true"></i></button></span>
  </div>
  <p {...ctl.Helper({ base: fieldGroupPrimitive().helper })}>We never share your email.</p>
</div>
