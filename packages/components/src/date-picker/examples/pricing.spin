<script lang="ts">
  import { datePicker } from "../date-picker.presentation.ts";

  const s = datePicker({ selectionMode: "range", value: ["2026-05-12", "2026-05-15"] });
</script>
<include file="./appointment.spin" />
