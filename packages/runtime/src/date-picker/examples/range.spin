<script lang="ts">
  import { datePicker } from "@spinjs/runtime/date-picker";

  const s = datePicker({ selectionMode: "range", value: ["2026-05-10", "2026-05-16"] });
</script>
<include file="./appointment.spin" />
