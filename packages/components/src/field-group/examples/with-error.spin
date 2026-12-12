<script lang="ts">
import { field, fieldGroup as fieldGroupPrimitive } from "@spinjs/components/primitives";
import { fieldGroup } from "../field-group.controller-def.ts";

const ctl = fieldGroup();
</script>

<div {...ctl.Root({ base: fieldGroupPrimitive().root })}>
  <label {...ctl.Label({ base: fieldGroupPrimitive().label })}>Email address</label>
  <div class={fieldGroupPrimitive().control}>
    <input {...ctl.Control({ base: field({}) })} type="email" defaultValue="not-an-email" />
  </div>
  <p {...ctl.Helper({ base: fieldGroupPrimitive().helper })}>We never share your email.</p>
  <p {...ctl.Error({ base: fieldGroupPrimitive().error })}>Enter a valid email address.</p>
</div>
