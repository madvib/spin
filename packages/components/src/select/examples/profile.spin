<script lang="ts">
import { select } from "@spinjs/components/select";

const view = props({ label: "Assign to" });

const s = select({
  items: [
    { "value": "sarah", "label": "Sarah Johnson" },
    { "value": "michael", "label": "Michael Chen" },
    { "value": "emily", "label": "Emily Rodriguez" },
    { "value": "david", "label": "David Kim" },
    { "value": "lisa", "label": "Lisa Thompson" },
  ],
});
</script>
<include file="./basic.spin" />
