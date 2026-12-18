<script lang="ts">
import { datePicker } from "@spinjs/spin/machines";

const datePick = datePicker({ selectionMode: "range", value: ["2026-05-12", "2026-05-15"] });
</script>
<include file="./appointment.spin" />
