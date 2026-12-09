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
import { ch, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";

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
    <div
      class={ui({
        display: "grid",
        gap: tokens.spacing[4],
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[4],
        gridTemplateColumns: { md: 2 },
      })}
    >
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
        <div
          class={ui({
            marginTop: tokens.spacing[3],
            display: "flex",
            flexWrap: "wrap",
            gap: tokens.spacing[2],
          })}
        >
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => selection.commands.setOpen(true)}
          >
            setOpen(true)
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => selection.commands.close()}
          >
            close()
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => selection.commands.clearValue()}
          >
            clearValue()
          </button>
        </div>
      </div>
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[2],
          textStyle: "body",
        })}
      >
        <p class={ui({ textStyle: "body" })}>
          <code class={ui({ textStyle: "code" })}>state.value</code>: <code class={ui({ textStyle: "code" })}>{JSON.stringify(value())}</code>
        </p>
        <p class={ui({ textStyle: "body" })}>
          Open: <code class={ui({ textStyle: "code" })}>{String(selection.state.open())}</code> · Focused:{" "}
          <code class={ui({ textStyle: "code" })}>{String(selection.state.focused())}</code> · Disabled:{" "}
          <code class={ui({ textStyle: "code" })}>{String(selection.state.disabled())}</code>
        </p>
        <ul class={ui({ listStyleType: "none", margin: 0, padding: 0 })}>
          {events().map((entry) => (
            <li>
              <code class={ui({ textStyle: "code" })}>{entry}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function ComponentControllers(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Controllers" lede="The host-side API for commands and reactive state." />
      <Markdown text={controllersMd} />
      <Section id="core" title="One binding, resolved lazily">
        <Code code={CORE_API} lang="ts" title="Core controller API" />
        <p class={ui({ maxWidth: ch(65) })}>
          The binding is never null. It resolves the element when a command or state read happens,
          which keeps ref timing and re-renders out of the component contract.
        </p>
      </Section>
      <Section id="demo" title="Commands and state, live">
        <p class={ui({ maxWidth: ch(65) })}>
          The select keeps its props and events on the element. The controller only sends commands
          and reads state.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <ControllerDemo />
        </div>
      </Section>
    </main>
  );
}
