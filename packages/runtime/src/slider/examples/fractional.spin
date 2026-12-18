<script lang="ts">
import { slider } from "@spinjs/spin/machines";

const range = slider({ value: [7.5], min: 5, max: 10, step: 0.01 });
</script>

<include file="./basic.spin" />
