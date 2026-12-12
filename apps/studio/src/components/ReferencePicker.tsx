import { icon } from "spin/icons";
import { createMemo, createSignal, For, Show } from "solid-js";
import { humanName } from "../lib/colors.ts";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, swatch } from "spin/primitives";
export function ReferencePicker(props: {
  /** Every colour the theme declares, with what each is worth now. */
  targets: readonly { path: string; name: string; hex: string | null; ramp?: boolean }[];
  /** The path the role follows, when it follows one. */
  current: string | null | undefined;
  /** The role's own hex when set: choosing it back unsets the reference. */
  ownHex?: string;
  onPick: (path: string) => void;
  onUnlink: () => void;
}) {
  const [query, setQuery] = createSignal("");
  // The machine lists; the host filters. `getRows` answers every row the
  // collection holds, so the query narrows the collection itself: rows
  // whose name or path do not contain the query never reach the panel.
  // Fresh array identity per query, because the row cache keys on it.
  const items = () => {
    const q = query().trim().toLowerCase();
    const prefix =
      q === ""
        ? []
        : props.targets.filter((target) => humanName(target.path).toLowerCase().startsWith(q));
    const matched =
      prefix.length > 0
        ? prefix
        : props.targets.filter(
            (target) =>
              q === "" ||
              humanName(target.path).toLowerCase().includes(q) ||
              target.path.toLowerCase().includes(q),
          );
    return matched.map((target) => ({
      value: `{${target.path}}`,
      label: humanName(target.path),
      meta: target.hex ? { swatch: target.hex } : undefined,
    }));
  };
  // The machine owns selection: value-change is the only commit channel.
  // Typing is search, not a draft — a half-typed query tabbed out of must
  // not commit, and custom values are refused: the palette is closed, so
  // only a pick writes. The committed choice shows in the chip above,
  // never in the box: the box always reads empty and searching, because
  // `clear` empties it on every pick and nothing here refills it. (The
  // literal-taking fields keep their own Enter/blur wiring in
  // ReferenceField; this component picks references, it does not take
  // values.)
  const active = () => props.targets.find((target) => target.path === props.current);
  const paletteTargets = createMemo(() =>
    props.targets.filter(
      (target) =>
        !target.ramp &&
        target.hex !== null &&
        (target.name === "primary" ||
          target.name === "secondary" ||
          target.name === "accent" ||
          target.name === "link" ||
          target.name.startsWith("semantic.")),
    ),
  );
  const rampTargets = createMemo(() =>
    props.targets.filter((target) => target.ramp && target.hex !== null),
  );
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <Show when={active()}>
        {(target) => (
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.primary,
              backgroundColor: tokens.color.surface,
              paddingInline: tokens.spacing[2],
              paddingBlock: tokens.spacing[1],
              textStyle: "caption",
            })}
          >
            <span
              class={ui({
                display: "flex",
                alignItems: "center",
                gap: tokens.spacing[2],
                borderRadius: tokens.radius.sm,
              })}
              title={target().path}
            >
              <swatch
                class={swatch({ size: "sm" })}
                style={{ "--swatch": target().hex ?? "" }}
                aria-hidden="true"
              />
              <span
                class={ui({
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textStyle: "caption-emphasized",
                })}
              >
                Follows {humanName(target().path)}
              </span>
            </span>
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  flexShrink: 0,
                  cursor: "pointer",
                  padding: 0,
                  opacity: 0.8,
                  states: { hover: { opacity: 1 } },
                }),
              )}
              title={props.ownHex ? `Use ${props.ownHex} instead` : "Stop following token"}
              aria-label={`Stop following ${humanName(target().path)}`}
              onClick={() => props.onUnlink()}
            >
              <span
                class={cx(
                  icon("close", { size: "sm" }),
                  ui({
                    display: "inline-block",
                    verticalAlign: em(-0.125),
                    fontSize: tokens.icon.sm,
                  }),
                )}
                aria-hidden="true"
              />
            </button>
          </div>
        )}
      </Show>
      <Show when={paletteTargets().length > 0}>
        <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[1] })}>
          <For each={paletteTargets()}>
            {(target) => (
              <button
                type="button"
                class={cx(
                  button({ tone: "bare" }),
                  ui({
                    cursor: "pointer",
                    borderRadius: tokens.radius.sm,
                    padding: 0,
                    transitionProperty: "transform",
                    states: { hover: { scale: 1.1 } },
                  }),
                  props.current === target.path
                    ? ui({
                        borderWidth: tokens.border.width_2,
                        borderStyle: "solid",
                        borderColor: tokens.color.primary,
                      })
                    : undefined,
                )}
                title={`Follow ${humanName(target.path)} (${target.hex ?? ""})`}
                aria-label={`Follow ${humanName(target.path)}`}
                onClick={() => props.onPick(target.path)}
              >
                <swatch
                  class={swatch({ size: "md" })}
                  style={{ "--swatch": target.hex ?? "" }}
                  aria-hidden="true"
                />
              </button>
            )}
          </For>
        </div>
      </Show>
      <Show when={rampTargets().length > 0}>
        <div class={ui({ display: "flex", gap: tokens.spacing[1] })}>
          <For each={rampTargets()}>
            {(target) => (
              <button
                type="button"
                class={cx(
                  button({ tone: "bare" }),
                  ui({
                    height: tokens.spacing[5],
                    flex: 1,
                    cursor: "pointer",
                    borderRadius: tokens.radius.sm,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    padding: 0,
                    transitionProperty: "transform",
                    states: { hover: { scale: 1.05 } },
                  }),
                  props.current === target.path
                    ? ui({
                        borderWidth: tokens.border.width_2,
                        borderColor: tokens.color.primary,
                      })
                    : undefined,
                )}
                style={{ background: target.hex ?? undefined }}
                title={`Follow ${humanName(target.path)} (${target.hex ?? ""})`}
                aria-label={`Follow ${humanName(target.path)}`}
                onClick={() => props.onPick(target.path)}
              />
            )}
          </For>
        </div>
      </Show>
      <studio-token-combobox
        prop:items={items()}
        prop:inputValue={""}
        prop:allowCustomValue={false}
        prop:selectionBehavior="clear"
        placeholder="Search the palette…"
        on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
          const next = event.detail.value[0];
          if (next !== undefined) props.onPick(next.slice(1, -1));
        }}
        on:input-value-change={(event: CustomEvent<{ inputValue: string }>) => {
          setQuery(event.detail.inputValue);
        }}
      />
    </div>
  );
}
