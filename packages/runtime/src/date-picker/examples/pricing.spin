<script lang="ts">
  import { datePicker } from "@spinjs/spin/date-picker";

  const s = datePicker({ selectionMode: "range", value: ["2026-05-12", "2026-05-15"] });
</script>
<include file="./appointment.spin" />
