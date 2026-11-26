/**
 * Controllers: the host-side command and reactive state API.
 */
import { createSignal } from "solid-js";
import type { JSX } from "solid-js";
import { useSpinController } from "@spinjs/components/solid";
import { select } from "@spinjs/components";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code, PageHeader, Section } from "../../../ui/index.ts";
import controllersMd from "../../../content/controllers.md?raw";

const ITEMS = [
  { value: "bun", label: "bun" },
  { value: "npm", label: "npm" },
  { value: "pnpm", label: "pnpm" },
] as const;

const CORE_API = `const selection = spinController(element, select);

selection.commands.setOpen(true);
const open = selection.state.open();
const stop = selection.subscribe(() => render(selection.state.open()));`;

function ControllerDemo(): JSX.Element {
  const [element, setElement] = createSignal<HTMLElement>();
  const selection = useSpinController(element, select);
  const [value, setValue] = createSignal<readonly string[]>(["bun"]);
  const [events, setEvents] = createSignal<readonly string[]>([]);
  return (
    <div class="grid gap-4 rounded-lg border bg-surface-raised p-4 md:grid-cols-2">
      <div>
        <docs-select
          ref={setElement}
          id="guide-components-demo"
          prop:items={[...ITEMS]}
          on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
            setValue(event.detail.value);
            setEvents((previous) =>
              [`value-change → ${event.detail.value.join(", ")}`, ...previous].slice(0, 4),
            );
          }}
        />
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            class="secondary s-sm"
            onClick={() => selection.commands.setOpen(true)}
          >
            setOpen(true)
          </button>
          <button type="button" class="secondary s-sm" onClick={() => selection.commands.close()}>
            close()
          </button>
          <button
            type="button"
            class="secondary s-sm"
            onClick={() => selection.commands.clearValue()}
          >
            clearValue()
          </button>
        </div>
      </div>
      <div class="flex flex-col gap-2 type-body">
        <p>
          <code>state.value</code>: <code>{JSON.stringify(value())}</code>
        </p>
        <p>
          Open: <code>{String(selection.state.open())}</code> · Focused:{" "}
          <code>{String(selection.state.focused())}</code> · Disabled:{" "}
          <code>{String(selection.state.disabled())}</code>
        </p>
        <ul class="flow-list">
          {events().map((entry) => (
            <li>
              <code>{entry}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function ComponentControllers(): JSX.Element {
  return (
    <main class="flex flex-col">
      <PageHeader title="Controllers" lede="The host-side API for commands and reactive state." />
      <Markdown text={controllersMd} />
      <Section id="core" title="One binding, resolved lazily">
        <Code code={CORE_API} lang="ts" title="Core controller API" />
        <p class="max-w-prose">
          The binding is never null. It resolves the element when a command or state read happens,
          which keeps ref timing and re-renders out of the component contract.
        </p>
      </Section>
      <Section id="demo" title="Commands and state, live">
        <p class="max-w-prose">
          The select keeps its props and events on the element. The controller only sends commands
          and reads state.
        </p>
        <div class="mt-3">
          <ControllerDemo />
        </div>
      </Section>
    </main>
  );
}
