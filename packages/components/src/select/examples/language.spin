<script lang="ts">
import { select } from "@spinjs/components/select";

const view = props({ label: "Language" });

const s = select({
  items: [
    { "value": "en", "label": "English" },
    { "value": "es", "label": "Spanish" },
    { "value": "fr", "label": "French" },
    { "value": "de", "label": "German" },
    { "value": "it", "label": "Italian" },
    { "value": "pt", "label": "Portuguese" },
    { "value": "ru", "label": "Russian" },
    { "value": "ja", "label": "Japanese" },
    { "value": "ko", "label": "Korean" },
    { "value": "zh", "label": "Chinese" },
  ],
});
</script>
<include file="./basic.spin" />
