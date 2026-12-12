/**
 * Controllers: the host-side command and reactive state API.
 */
import { createEffect, createSignal } from "solid-js";
import type { JSX } from "solid-js";
import { useSpinController } from "@spinjs/components/solid";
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

const CORE_API = `const selection = useSpinController(select);

<acme-select-basic ref={selection.ref} />;
selection.commands.setOpen(true);
const open = selection.controller()?.open;`;

function ControllerDemo(): JSX.Element {
  const selection = useSpinController(select);
  const [value, setValue] = createSignal<readonly string[]>(["bun"]);
  const [open, setOpen] = createSignal(false);
  const [focused, setFocused] = createSignal<boolean | undefined>(undefined);
  const [disabled, setDisabled] = createSignal<boolean | undefined>(undefined);
  const [events, setEvents] = createSignal<readonly string[]>([]);
  createEffect(() => {
    const current = selection.controller();
    if (current !== undefined) {
      setValue(current.value);
      setOpen(current.open);
    }
  });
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
          ref={selection.ref}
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
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => {
              const current = selection.controller();
              setFocused(current?.focused);
              setDisabled(current?.disabled);
            }}
          >
            Read state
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
          <code class={ui({ textStyle: "code" })}>state.value</code>:{" "}
          <code class={ui({ textStyle: "code" })}>{JSON.stringify(value())}</code>
        </p>
        <p class={ui({ textStyle: "body" })}>
          Open: <code class={ui({ textStyle: "code" })}>{String(open())}</code> · Focused:{" "}
          <code class={ui({ textStyle: "code" })}>{String(focused())}</code> · Disabled:{" "}
          <code class={ui({ textStyle: "code" })}>{String(disabled())}</code>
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
      <Section id="core" title="Handed off once, by the component">
        <Code code={CORE_API} lang="ts" title="Core controller API" />
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The component creates its machine and hands the controller to whoever sets the
          property. There is no lookup: the handle you receive is the instance inside that
          element, and it is released when the element goes away.
        </p>
      </Section>
      <Section id="demo" title="Commands and state, live">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The select keeps its props and events on the element. The controller only sends
          commands and reads state; reads are snapshots, so this demo refreshes them from the
          element's events.
        </p>
        <div class={ui({ marginTop: tokens.spacing[3] })}>
          <ControllerDemo />
        </div>
      </Section>
    </main>
  );
}
