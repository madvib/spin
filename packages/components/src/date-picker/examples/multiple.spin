<script lang="ts">
  import { datePicker } from "../date-picker.presentation.ts";

  const machine = datePicker({ selectionMode: "multiple", value: ["2026-05-10", "2026-05-14", "2026-05-18"] });
</script>
<include file="./appointment.spin" />
