<script lang="ts">
import { slider } from "../slider.presentation.ts";

const machine = slider({ value: [7.5], min: 5, max: 10, step: 0.01 });
</script>

<include file="./basic.spin" />
