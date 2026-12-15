<script lang="ts">
  import type { Subject } from "../subjects.ts";
  import DialogSubject from "./subjects/DialogSubject.svelte";
  import FieldsetSubject from "./subjects/FieldsetSubject.svelte";
  import StatsSubject from "./subjects/StatsSubject.svelte";
  import TokensSubject from "./subjects/TokensSubject.svelte";

  let { subject }: { subject: Subject } = $props();
</script>

{#if subject === "fieldset"}
  <FieldsetSubject />
{:else if subject === "tokens"}
  <TokensSubject />
{:else if subject === "dialog"}
  <DialogSubject />
{:else}
  <StatsSubject />
{/if}
