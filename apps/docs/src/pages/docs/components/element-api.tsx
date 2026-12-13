/**
 * Element API: commands through the handed-off controller, state from events.
 */
import { createSignal } from "solid-js";
import type { JSX } from "solid-js";
import { select } from "@spinjs/runtime";
import type { ControllerFor } from "@spinjs/runtime/runtime";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import elementApiMd from "../../../content/element-api.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const ITEMS = [
  { value: "bun", label: "bun" },
  { value: "npm", label: "npm" },
  { value: "pnpm", label: "pnpm" },
] as const;

const CORE_API = `let controller: ControllerFor<typeof select> | undefined;

<acme-select-basic
  prop:receiveControllers={(value) => {
    controller = value?.s;
  }}
/>;
controller?.commands.setOpen(true);`;

function ElementApiDemo(): JSX.Element {
  const [controller, setController] = createSignal<ControllerFor<typeof select> | undefined>(
    undefined,
  );
  const [value, setValue] = createSignal<readonly string[]>(["bun"]);
  const [open, setOpen] = createSignal(false);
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
          id="guide-components-demo"
          prop:receiveControllers={(value: { s: ControllerFor<typeof select> } | undefined) =>
            setController(value?.s)
          }
          prop:items={[...ITEMS]}
          on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
            setValue(event.detail.value);
            setEvents((previous) =>
              [`value-change → ${event.detail.value.join(", ")}`, ...previous].slice(0, 4),
            );
          }}
          on:open-change={(event: CustomEvent<{ open: boolean }>) => {
            setOpen(event.detail.open);
            setEvents((previous) =>
              [`open-change → ${String(event.detail.open)}`, ...previous].slice(0, 4),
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
            onClick={() => controller()?.commands.setOpen(true)}
          >
            setOpen(true)
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => controller()?.commands.close()}
          >
            close()
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => controller()?.commands.clearValue()}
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
          <code class={ui({ textStyle: "code" })}>value</code>:{" "}
          <code class={ui({ textStyle: "code" })}>{JSON.stringify(value())}</code>
        </p>
        <p class={ui({ textStyle: "body" })}>
          Open: <code class={ui({ textStyle: "code" })}>{String(open())}</code>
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

export default function ComponentElementApi(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Element API"
        lede="Commands go through the handed-off controller; state arrives as events."
      />
      <Markdown text={elementApiMd} />
      <Section id="core" title="Handed off once, called by name">
        <Code code={CORE_API} lang="ts" title="Core element API" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The component creates its machine inside the element and disposes it with itself. An
          exported machine binding hands its controller to your callback once, at mount: there is no
          lookup and no second object to keep in sync.
        </p>
      </Section>
      <Section id="demo" title="Commands and state, live">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The buttons below call methods on this select element. Its value and open state reach this
          page as events, the same way any other change would.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <ElementApiDemo />
        </div>
      </Section>
    </main>
  );
}
