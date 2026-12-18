<script lang="ts">
import { field, fieldGroup as fieldGroupPrimitive } from "@spinjs/spin/primitives";
import { fieldGroup } from "@spinjs/spin/machines";

const f = fieldGroup();
</script>

<div {...f.Root({ base: fieldGroupPrimitive().root })}>
  <label {...f.Label({ base: fieldGroupPrimitive().label })}>Email address</label>
  <div class={fieldGroupPrimitive().control}>
    <input {...f.Control({ base: field({}) })} type="email" defaultValue="not-an-email" />
  </div>
  <p {...f.Helper({ base: fieldGroupPrimitive().helper })}>We never share your email.</p>
  <p {...f.Error({ base: fieldGroupPrimitive().error })}>Enter a valid email address.</p>
</div>
