/**
 * Code snippets for the Components & Runtime subgroup (`/docs/components/*`).
 */
export const AUTHORING_SNIPPETS = {
  copySelect: `npx spin component copy select basic`,
  solidController: `import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";

const ctl = useSpinController(el, select);
ctl.commands.setOpen(true);

<app-select
  prop:items={[{ value: "bun", label: "bun" }]}
  on:value-change={(event) => console.log(event.detail.value)}
/>`,
  runtimeSignals: `import { computed, effect, signal } from "@spinjs/components/runtime";

const count = signal(0);
const doubled = computed(() => count() * 2);
effect(() => {
  console.log("count:", count(), "doubled:", doubled());
});`,
} as const;
