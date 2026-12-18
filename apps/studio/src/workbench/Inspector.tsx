import { createSignal, For, onCleanup, Show } from "solid-js";
import { cx, pct, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { button } from "studio-ui/primitives";
import type { Binding, Selection } from "./probe.ts";
import { caption, mono, quiet, row, spread, surface } from "./chrome.ts";
import { interactions, Choice, OutlineContent } from "./LiveControls.tsx";
import { TokenPanel } from "./TokenPanel.tsx";
import { ElementFacts } from "./ElementFacts.tsx";
import type { Preview } from "./token-session.ts";

function Machine(props: { binding: Binding; host: Element; isolated: boolean }) {
  const machine = props.binding;
  const { states, edges } = machine.graph();
  const controls = interactions(props.host, machine, edges);
  const [active, setActive] = createSignal(machine.state());
  const [last, setLast] = createSignal<string>();
  const [action, setAction] = createSignal<string>();
  const [expanded, setExpanded] = createSignal(false);
  onCleanup(
    machine.observe((event, from, to) => {
      setActive(to);
      if (from !== to) {
        setLast(`${from} → ${event} → ${to}`);
        setAction(undefined);
      } else {
        setAction(event);
      }
    }),
  );
  const next = () =>
    edges.filter(
      (edge) =>
        edge.from === active() ||
        (edge.from === "*" &&
          !edges.some((local) => local.from === active() && local.event === edge.event)),
    );
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div class={spread}>
        <span class={caption}>State</span>
        <Show when={states.some((name) => controls.action(name))}>
          <span class={caption}>Select to try</span>
        </Show>
      </div>
      <div
        data-preserve-focus=""
        role="group"
        aria-label={`${machine.name} machine`}
        class={ui({
          display: "flex",
          gap: tokens.spacing[1],
          padding: tokens.spacing[3],
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.neutral[50],
          minHeight: tokens.spacing[12],
        })}
      >
        <For each={states}>
          {(name, index) => {
            const previous = states[index() - 1];
            const forward = edges.some(({ from, to }) => from === previous && to === name);
            const reverse = edges.some(({ from, to }) => from === name && to === previous);
            return (
              <>
                <Show when={previous && (forward || reverse)}>
                  <span aria-hidden="true" class={ui({ color: tokens.color.neutral[600] })}>
                    {forward && reverse ? "⇄" : forward ? "→" : "←"}
                  </span>
                </Show>
                <button
                  type="button"
                  aria-current={active() === name ? "step" : undefined}
                  aria-disabled={active() === name || !controls.action(name)}
                  title={
                    active() === name
                      ? "Current state"
                      : (controls.action(name) ?? "Use the component to reach this state")
                  }
                  on:pointerdown={(event) => event.preventDefault()}
                  on:click={() => {
                    if (active() !== name && controls.action(name)) controls.reach(name);
                  }}
                  class={cx(
                    button({ tone: "bare", size: "xs" }),
                    ui({
                      display: "inline-flex",
                      alignItems: "center",
                      gap: tokens.spacing[1],
                      textStyle: "code",
                      fontSize: tokens.font.size.xs,
                      paddingInline: tokens.spacing[2],
                      paddingBlock: tokens.spacing[1],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      transitionProperty: "colors",
                      transitionDuration: tokens.motion.duration.fast,
                    }),
                    active() === name
                      ? ui({
                          color: tokens.color.on_primary,
                          backgroundColor: tokens.color.primary,
                          borderColor: tokens.color.primary,
                        })
                      : ui({
                          color: tokens.color.neutral[700],
                          backgroundColor: tokens.color.neutral[100],
                          borderColor: tokens.color.neutral[300],
                          states: {
                            hover: {
                              color: tokens.color.primary,
                              backgroundColor: tokens.color.neutral[200],
                            },
                          },
                        }),
                  )}
                >
                  <span
                    aria-hidden="true"
                    class={cx(
                      ui({
                        width: tokens.spacing[1],
                        height: tokens.spacing[1],
                        borderRadius: tokens.radius.full,
                      }),
                      active() === name
                        ? ui({ backgroundColor: tokens.color.on_primary })
                        : undefined,
                    )}
                  />
                  {name}
                </button>
              </>
            );
          }}
        </For>
      </div>
      <div class={spread}>
        <span class={mono}>
          {last() ?? (action() ? `${active()} → ${action()} → ${active()}` : `Live · ${active()}`)}
          <Show when={last() && action() && !expanded()}>
            <span> · {action()}</span>
          </Show>
        </span>
        <button
          type="button"
          class={quiet}
          aria-expanded={expanded()}
          aria-label="Transitions"
          title="Transitions from the current state"
          on:click={() => setExpanded(!expanded())}
        >
          <span class={icon("activity", { size: "sm" })} />
        </button>
      </div>
      <Show when={props.isolated}>
        <Choice controls={controls} />
      </Show>
      <Show when={expanded()}>
        <div
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[1],
            maxHeight: tokens.spacing[40],
            overflowY: "auto",
          })}
        >
          <Show when={last() && action()}>
            {(event) => <span class={mono}>Latest event · {event()}</span>}
          </Show>
          <span class={ui({ textStyle: "caption-emphasized" })}>From {active()}</span>
          <For each={next()} fallback={<span class={mono}>Terminal state</span>}>
            {(edge) => (
              <div class={cx(mono, spread)}>
                <span>
                  {edge.event}
                  {edge.guarded ? " ?" : ""}
                </span>
                <span>{edge.to ?? "action"}</span>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

export function Inspector(props: {
  selection: Selection;
  preview: Preview;
  close?: () => void;
  isolate?: () => void;
  standalone?: boolean;
  move?: () => void;
  left?: boolean;
}) {
  const selection = props.selection;
  const name = selection.source ? (selection.binding?.name ?? selection.host.localName) : "Inspect";
  return (
    <section
      aria-label="Inspector"
      class={cx(
        surface,
        ui({
          width: rem(22),
          maxWidth: "full",
          flexShrink: 0,
          boxSizing: "border-box",
          maxHeight: pct(100),
          overflowY: "auto",
          overscrollBehavior: "contain",
          animationName: "fade-in",
          animationDuration: tokens.motion.duration.fast,
          states: { motionReduce: { animationName: "none" } },
        }),
      )}
    >
      <div class={spread}>
        <div class={row}>
          <span
            class={cx(
              selection.source
                ? icon("box", { size: "md" })
                : icon("square-mouse-pointer", { size: "md" }),
              ui({ color: tokens.color.primary, flexShrink: 0 }),
            )}
          />
          <span class={ui({ textStyle: "heading", overflowWrap: "anywhere" })}>{name}</span>
          <Show when={selection.part}>
            <span class={icon("chevron-right", { size: "sm" })} />
            <span class={ui({ textStyle: "label", color: tokens.color.neutral[700] })}>
              {selection.part}
            </span>
          </Show>
        </div>
        <Show when={props.close}>
          <div class={row}>
            <button
              type="button"
              class={quiet}
              aria-label={props.left ? "Move inspector right" : "Move inspector left"}
              title="Switch inspector side"
              on:click={props.move}
              data-preserve-focus=""
            >
              <span
                class={
                  props.left
                    ? icon("panel-right", { size: "sm" })
                    : icon("panel-left", { size: "sm" })
                }
              />
            </button>
            <button type="button" aria-label="Close inspector" class={quiet} on:click={props.close}>
              <span class={icon("close", { size: "sm" })} />
            </button>
          </div>
        </Show>
      </div>
      <Show
        when={selection.source}
        fallback={<ElementFacts selection={selection} preview={props.preview} />}
      >
        <div class={cx(row, mono)}>
          <span class={icon("code", { size: "sm" })} />
          {selection.source}
        </div>
      </Show>
      <Show when={selection.source && props.isolate}>
        <div class={spread}>
          <span class={mono}>{selection.host.localName}</span>
          <button
            type="button"
            data-preserve-focus=""
            class={cx(button({ size: "xs", tone: "subtle" }), row)}
            on:click={props.isolate}
          >
            <span class={icon("frame", { size: "sm" })} />
            Isolate
          </button>
        </div>
      </Show>
      <Show when={props.standalone !== undefined}>
        <OutlineContent selection={selection} standalone={!!props.standalone} />
      </Show>
      <Show when={selection.binding}>
        {(binding) => (
          <Machine
            binding={binding()}
            host={selection.host}
            isolated={props.standalone !== undefined}
          />
        )}
      </Show>
      <Show when={selection.source}>
        <TokenPanel selection={selection} preview={props.preview} />
      </Show>
    </section>
  );
}
