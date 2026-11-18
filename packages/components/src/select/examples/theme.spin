<script lang="ts">
import { select } from "../select.presentation.ts";

const s = select({
  items: [{ "value": "light", "label": "Light" }, {
    "value": "dark",
    "label": "Dark",
  }, { "value": "system", "label": "System" }],
});
</script>
<include file="./basic.spin" />
