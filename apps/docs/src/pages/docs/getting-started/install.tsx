import { createSignal, For, type JSX } from "solid-js";
import { Markdown } from "../../../markdown/markdown.tsx";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { bundlers, setup } from "./getting-started.snippets.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

function BundlerPicker(): JSX.Element {
  const list = bundlers;
  const [selectedId, setSelectedId] = createSignal("vite");
  const current = () => list.find((item) => item.id === selectedId()) ?? list[0]!;
  const buttons: HTMLButtonElement[] = [];

  function onKeyDown(event: KeyboardEvent): void {
    const index = list.findIndex((item) => item.id === selectedId());
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = (index + 1) % list.length;
        break;
      case "ArrowLeft":
        next = (index - 1 + list.length) % list.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = list.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setSelectedId(list[next]!.id);
    buttons[next]?.focus();
  }

  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[3] })}>
      <div
        role="tablist"
        aria-label="Bundler"
        onKeyDown={onKeyDown}
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_sunken,
          padding: tokens.spacing[1],
        })}
      >
        <For each={list}>
          {(tab, index) => {
            const active = () => selectedId() === tab.id;
            return (
              <button
                type="button"
                role="tab"
                ref={(element) => {
                  buttons[index()] = element;
                }}
                id={`bundler-tab-${tab.id}`}
                aria-controls="bundler-panel"
                aria-selected={active()}
                tabIndex={active() ? 0 : -1}
                onClick={() => setSelectedId(tab.id)}
                class={
                  active()
                    ? cx(
                        button({ tone: "bare" }),
                        ui({
                          borderRadius: tokens.radius.md,
                          paddingInline: tokens.spacing[3],
                          paddingBlock: tokens.spacing[1],
                          textStyle: "caption-emphasized",
                          backgroundColor: tokens.color.surface,
                          color: tokens.color.primary,
                          boxShadow: tokens.shadow.sm,
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                        }),
                      )
                    : cx(
                        button({ tone: "bare" }),
                        ui({
                          borderRadius: tokens.radius.md,
                          paddingInline: tokens.spacing[3],
                          paddingBlock: tokens.spacing[1],
                          textStyle: "caption-emphasized",
                          color: tokens.color.text_muted,
                          transitionProperty: "colors",
                          transitionDuration: tokens.motion.duration.fast,
                          states: { hover: { color: tokens.color.primary } },
                        }),
                      )
                }
              >
                {tab.name}
              </button>
            );
          }}
        </For>
      </div>
      <div id="bundler-panel" role="tabpanel" aria-labelledby={`bundler-tab-${current().id}`}>
        <Markdown text={current().text} />
      </div>
    </div>
  );
}

export default function Install(): JSX.Element {
  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader title="Bundler Setup" lede="Connect the Spin plugin to your existing build." />
      <For each={setup}>
        {(step) => (
          <Section id={step.id} title={step.title}>
            <Markdown text={step.text} />
            {step.bundlers && <BundlerPicker />}
          </Section>
        )}
      </For>
    </main>
  );
}
