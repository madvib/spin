<script lang="ts">
  import { datePicker } from "@spinjs/runtime/date-picker";

  const s = datePicker({ value: ["2026-05-15"], min: "2026-05-05", max: "2026-05-25" });
</script>
<include file="./appointment.spin" />
