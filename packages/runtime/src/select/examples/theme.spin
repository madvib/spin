<script lang="ts">
import { select } from "@spinjs/spin/machines";

const view = props({ label: "Appearance" });

const s = select({
  items: [
    { value: "light", label: "Light" },
    {
      value: "dark",
      label: "Dark",
    },
    { value: "system", label: "System" },
  ],
});
</script>
<include file="./basic.spin" />
