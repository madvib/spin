<script lang="ts">
  import { datePicker } from "../date-picker.presentation.ts";

  const machine = datePicker({ value: ["2026-05-15"], min: "2026-05-05", max: "2026-05-25" });
</script>
<include file="./appointment.spin" />
