/**
 * Controllers: commands as element methods, state from events.
 */
import { createSignal } from "solid-js";
import type { JSX } from "solid-js";
import { select } from "@spinjs/components";
import { Markdown } from "../../../markdown/markdown.tsx";
import { Code } from "@docs/ui/code-frame.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import controllersMd from "../../../content/controllers.md?raw";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const ITEMS = [
  { value: "bun", label: "bun" },
  { value: "npm", label: "npm" },
  { value: "pnpm", label: "pnpm" },
] as const;

const CORE_API = `let el: HTMLElementTagNameMap["acme-select-basic"] | undefined;

<acme-select-basic
  ref={(node) => {
    el = node;
  }}
/>;
el?.setOpen(true);`;

function ControllerDemo(): JSX.Element {
  let el: HTMLElementTagNameMap["docs-select"] | undefined;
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
          ref={(node) => {
            el = node;
          }}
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
            onClick={() => el?.setOpen(true)}
          >
            setOpen(true)
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => el?.close()}
          >
            close()
          </button>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => el?.clearValue()}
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

export default function ComponentControllers(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Controllers" lede="Commands are methods on the element; state arrives as events." />
      <Markdown text={controllersMd} />
      <Section id="core" title="Held by ref, called by name">
        <Code code={CORE_API} lang="ts" title="Core controller API" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The component creates its machine inside the element and disposes it with itself.
          Holding the element is holding the instance: there is no lookup and no second
          object to keep in sync.
        </p>
      </Section>
      <Section id="demo" title="Commands and state, live">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The buttons below call methods on this select element. Its value and open state
          reach this page as events, the same way any other change would.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <ControllerDemo />
        </div>
      </Section>
    </main>
  );
}
