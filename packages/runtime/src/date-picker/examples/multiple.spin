<script lang="ts">
  import { datePicker } from "@spinjs/spin/machines";

  const s = datePicker({ selectionMode: "multiple", value: ["2026-05-10", "2026-05-14", "2026-05-18"] });
</script>
<include file="./appointment.spin" />
