<script lang="ts">
import { select } from "@spinjs/components/select";

const view = props({ label: "Category" });

const s = select({
  items: [
    { "value": "react", "label": "React" },
    { "value": "vue", "label": "Vue" },
    { "value": "angular", "label": "Angular" },
    { "value": "svelte", "label": "Svelte" },
    { "value": "ui-design", "label": "UI Design" },
    { "value": "ux-design", "label": "UX Design" },
    { "value": "graphic-design", "label": "Graphic Design" },
    { "value": "product-management", "label": "Product Management" },
    { "value": "marketing", "label": "Marketing" },
    { "value": "sales", "label": "Sales" },
  ],
});
</script>
<include file="./basic.spin" />
