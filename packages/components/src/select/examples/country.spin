<script lang="ts">
import { select } from "@spinjs/components/select";

const view = props({ label: "Country" });

const s = select({
  items: [
    { "value": "us", "label": "United States" },
    { "value": "uk", "label": "United Kingdom" },
    { "value": "ca", "label": "Canada" },
    { "value": "de", "label": "Germany" },
    { "value": "fr", "label": "France" },
    { "value": "jp", "label": "Japan" },
    { "value": "au", "label": "Australia" },
    { "value": "br", "label": "Brazil" },
  ],
});
</script>
<include file="./basic.spin" />
