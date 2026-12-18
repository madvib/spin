<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field, fieldGroup as fieldGroupPrimitive } from "@spinjs/spin/primitives";
import { fieldGroup } from "@spinjs/spin/machines";

const f = fieldGroup();
</script>

<div {...f.Root({ base: fieldGroupPrimitive().root })}>
  <label {...f.Label({ base: fieldGroupPrimitive().label })}>Email address</label>
  <div class={fieldGroupPrimitive().control}>
    <span {...f.Icon({ base: fieldGroupPrimitive().icon })}><i class={icon("mail")} aria-hidden="true"></i></span>
    <input {...f.Control({ base: field({}) })} type="email" placeholder="you@example.com" />
    <span {...f.Action({ base: fieldGroupPrimitive().action })}><button type="button" class={button({ tone: "ghost", size: "sm" })} aria-label="Check address"><i class={icon("check")} aria-hidden="true"></i></button></span>
  </div>
  <p {...f.Helper({ base: fieldGroupPrimitive().helper })}>We never share your email.</p>
</div>
