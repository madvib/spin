<script lang="ts">
import { toggleGroup } from "@spinjs/spin/toggle-group";

const s = toggleGroup({
  items: [{ "value": "bold", "label": "Bold" }, {
    "value": "italic",
    "label": "Italic",
  }, { "value": "underline", "label": "Underline" }],
  multiple: true,
  defaultValue: ["bold"],
});
</script>

<include file="./basic.spin" />
