import { createMemo, createSignal, For, Show } from "solid-js";
import { activeTree, noteRefusal, refusalFor, setThemeText, themeText } from "../../lib/store.ts";
import {
  attachedStyle,
  elementTargets,
  styleGroups,
  styleEdits,
  trimRefusal,
  trimStyle,
  type StyleGroup,
} from "../../lib/tokens.ts";
import { SENTENCE } from "../../lib/specimen-copy.ts";
import { editToken, upsertToken } from "../../lib/editing.ts";
import ValueInput from "../../components/demos/ValueInput.tsx";
import StudioSelect from "../../components/StudioSelect.tsx";
import { Badge, ConcernPage, Section } from "../../components/Concern.tsx";
import { ELEMENT_SPECIMENS } from "./type-shared.ts";
import { cx, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button, table } from "spin/primitives";

const FLEX_CENTER = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
const FLEX_BETWEEN = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
  flexWrap: "wrap",
});
const SPECIMEN_TEXT = ui({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontFamily: v("--specimen-font-family", tokens.font.family.body),
  fontSize: v("--specimen-font-size", tokens.font.size.md),
  fontWeight: v("--specimen-font-weight", tokens.font.weight.regular),
  letterSpacing: v("--specimen-letter-spacing", tokens.font.tracking.normal),
  lineHeight: v("--specimen-line-height", tokens.font.leading.normal),
});
const ELEMENT_SPECIMEN_TEXT = ui({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontFamily: v("--element-specimen-font-family", tokens.font.family.body),
  fontSize: v("--element-specimen-font-size", tokens.font.size.md),
  fontWeight: v("--element-specimen-font-weight", tokens.font.weight.regular),
});

function specimenVars(group: StyleGroup): Record<string, string> {
  const out: Record<string, string> = {};
  for (const row of group.fields) {
    if (row.path.endsWith(".family")) out["--specimen-font-family"] = `var(${row.variable})`;
    if (row.path.endsWith(".size")) out["--specimen-font-size"] = `var(${row.variable})`;
    if (row.path.endsWith(".weight")) out["--specimen-font-weight"] = `var(${row.variable})`;
    if (row.path.endsWith(".tracking"))
      out["--specimen-letter-spacing"] = `var(${row.variable})`;
    if (row.path.endsWith(".leading")) out["--specimen-line-height"] = `var(${row.variable})`;
  }
  return out;
}

export default function TypeStylesPage() {
  const groups = createMemo(() => styleGroups(activeTree()));
  const [selectedName, setSelectedName] = createSignal<string>("display");
  const selectedGroup = createMemo(
    () => groups().find((g) => g.name === selectedName()) ?? groups()[0],
  );
  return (
    <ConcernPage title="Type">
      <Section
        title="Styles"
        fact={`${groups().length} styles`}
        info="Named type styles: the theme's complete tuples, spent with type-<name>. Select any style to inspect and edit its family, size, weight, tracking, and leading."
      >
        <div
          class={ui({
            display: "grid",
            minWidth: 0,
            alignItems: "start",
            gap: tokens.spacing[4],
            gridTemplateColumns: { lg: 2 },
          })}
        >
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
              minWidth: 0,
            })}
          >
            <ul
              class={ui({
                display: "flex",
                minWidth: 0,
                flexDirection: "column",
                gap: tokens.spacing[2],
              })}
            >
              <For each={groups()}>
                {(group) => {
                  const active = () => selectedGroup()?.name === group.name;
                  return (
                    <li class={ui({ minWidth: 0 })}>
                      <button
                        type="button"
                        class={cx(
                          button({ tone: "bare" }),
                          ui({
                            display: "flex",
                            minWidth: 0,
                            width: "full",
                            flexDirection: "column",
                            alignItems: "stretch",
                            gap: tokens.spacing[2],
                            overflow: "hidden",
                            borderRadius: tokens.radius.lg,
                            borderWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                            backgroundColor: tokens.color.surface_raised,
                            padding: tokens.spacing[3],
                            textAlign: "left",
                            transitionProperty: "colors",
                            states: { hover: { borderColor: tokens.color.primary } },
                          }),
                          active()
                            ? ui({
                                borderColor: tokens.color.primary,
                                borderWidth: tokens.border.width_2,
                              })
                            : undefined,
                        )}
                        aria-pressed={active()}
                        onClick={() => setSelectedName(group.name)}
                      >
                        <span class={FLEX_BETWEEN}>
                          <span class={FLEX_CENTER}>
                            <span class={ui({ textStyle: "label" })}>{group.name}</span>
                            <code class={ui({ textStyle: "code" })}>type-{group.name}</code>
                          </span>
                          <Show when={group.owned}>
                            <Badge tone="info">owned</Badge>
                          </Show>
                        </span>
                        <span
                          data-studio-specimen=""
                          class={cx(
                            SPECIMEN_TEXT,
                            ui({
                              display: "block",
                              width: "full",
                              borderRadius: tokens.radius.sm,
                              backgroundColor: tokens.color.surface,
                              paddingInline: tokens.spacing[2],
                              paddingBlock: tokens.spacing[1],
                            }),
                          )}
                          style={specimenVars(group)}
                        >
                          {SENTENCE}
                        </span>
                      </button>
                    </li>
                  );
                }}
              </For>
            </ul>
            <AddStyle onAdded={(added) => setSelectedName(added)} />
          </div>
          <Show when={selectedGroup()}>
            {(group) => (
              <div
                class={ui({
                  minWidth: 0,
                  position: { lg: "sticky" },
                  top: { lg: tokens.spacing[4] },
                })}
              >
                <StyleCard group={group()} />
              </div>
            )}
          </Show>
        </div>
      </Section>

      <Section
        title="Elements"
        fact={`${elementTargets(activeTree()).length} elements`}
        info="Which style each HTML element reads."
      >
        <div class={ui({ overflow: "auto" })}>
          <table class={table({})}>
            <thead>
              <tr>
                <th>Element</th>
                <th>Specimen</th>
                <th>Reads</th>
              </tr>
            </thead>
            <tbody>
              <For each={elementTargets(activeTree())}>
                {(element) => <AttachmentRow element={element} />}
              </For>
            </tbody>
          </table>
        </div>
      </Section>
    </ConcernPage>
  );
}

function StyleCard(props: { group: StyleGroup }) {
  const name = () => props.group.name;
  const trim = (): void => {
    const refusal = trimRefusal(themeText(), name());
    if (refusal !== undefined) {
      noteRefusal(refusal);
      return;
    }
    let next: string;
    try {
      next = trimStyle(themeText(), name());
    } catch (err) {
      noteRefusal(err instanceof Error ? err.message : String(err));
      return;
    }
    setThemeText(next, [`font.style.${name()}`]);
  };
  return (
    <div
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[2],
        minWidth: 0,
        borderRadius: tokens.radius.lg,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        padding: tokens.spacing[4],
      })}
    >
      <div class={FLEX_BETWEEN}>
        <div class={cx(FLEX_CENTER, ui({ flexWrap: "wrap" }))}>
          <span class={ui({ textStyle: "title" })}>{name()}</span>
          <Show when={props.group.owned}>
            <span title="Owned styles stay: every theme keeps them, so there is nothing to trim.">
              <Badge tone="info">owned</Badge>
            </span>
          </Show>
          <code class={ui({ textStyle: "code" })}>type-{name()}</code>
          <code class={ui({ textStyle: "code" })}>font.style.{name()}</code>
        </div>
        <Show when={!props.group.owned}>
          <button
            type="button"
            class={cx(
              button({ tone: "bare" }),
              ui({ textStyle: "caption-emphasized", color: tokens.color.primary }),
            )}
            title={`Trim ${name()} from the theme`}
            aria-label={`Trim ${name()} from the theme`}
            onClick={trim}
          >
            trim
          </button>
        </Show>
      </div>
      <div
        data-studio-specimen=""
        class={ui({
          minWidth: 0,
          overflow: "hidden",
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          padding: tokens.spacing[3],
        })}
      >
        <p class={SPECIMEN_TEXT} style={specimenVars(props.group)}>
          {SENTENCE}
        </p>
      </div>
      <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <For each={props.group.fields}>
          {(row) => (
            <li
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[2],
                flexWrap: "wrap",
                borderBottomWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                paddingBlock: tokens.spacing[2],
                states: {
                  last: {
                    borderBottomWidth: 0,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                  },
                },
              })}
            >
              <span class={FLEX_CENTER}>
                <span
                  class={ui({
                    width: tokens.spacing[20],
                    flexShrink: 0,
                    textTransform: "capitalize",
                    textStyle: "label",
                  })}
                >
                  {row.path.split(".").pop()}
                </span>
                <code class={ui({ textStyle: "code" })}>{row.path}</code>
              </span>
              <ValueInput
                value={row.value}
                type={row.type}
                onCommit={(value) => editToken(row.path.split("."), value)}
                variable={row.variable}
                label={row.path}
              />
            </li>
          )}
        </For>
      </ul>
      <Show when={refusalFor(`font.style.${name()}`)}>
        {(message) => (
          <p class={ui({ color: tokens.color.semantic.error })} role="alert">
            {message()}
          </p>
        )}
      </Show>
    </div>
  );
}

function AddStyle(props: { onAdded?: (name: string) => void }) {
  const [name, setName] = createSignal("");
  const add = (): void => {
    const trimmed = name().trim();
    let next: string;
    try {
      next = styleEdits(themeText(), trimmed);
    } catch (err) {
      noteRefusal(err instanceof Error ? err.message : String(err));
      return;
    }
    if (setThemeText(next, [`font.style.${trimmed}`])) {
      setName("");
      props.onAdded?.(trimmed);
    }
  };
  return (
    <div
      data-studio-chrome=""
      class={ui({
        display: "flex",
        alignItems: "center",
        gap: tokens.spacing[2],
        flexWrap: "wrap",
      })}
    >
      <label class={FLEX_CENTER}>
        New style
        <input
          type="text"
          class={ui({ width: tokens.spacing[36] })}
          placeholder="aside"
          value={name()}
          onInput={(event) => setName(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") add();
          }}
          aria-label="New style name"
        />
      </label>
      <button type="button" class={button({ tone: "secondary", size: "sm" })} onClick={add}>
        Add style
      </button>
    </div>
  );
}

function AttachmentRow(props: { element: string }) {
  const attached = () => attachedStyle(activeTree(), props.element);
  const names = () => styleGroups(activeTree()).map((group) => group.name);
  const specimen = (): Record<string, string> => ({
    "--element-specimen-font-family": `var(--element-${props.element}-type-family)`,
    "--element-specimen-font-size": `var(--element-${props.element}-type-size)`,
    "--element-specimen-font-weight": `var(--element-${props.element}-type-weight)`,
  });
  const repoint = (style: string): void => {
    if (!names().includes(style)) {
      noteRefusal(`“${style}” is not a style this theme declares.`);
      return;
    }
    upsertToken(["element", props.element, "type"], "typography", `{font.style.${style}}`, "base");
  };
  return (
    <tr>
      <td>
        <code class={ui({ textStyle: "code" })}>{`<${props.element}>`}</code>
      </td>
      <td>
        <p class={ELEMENT_SPECIMEN_TEXT} style={specimen()}>
          {ELEMENT_SPECIMENS[props.element] ?? props.element}
        </p>
      </td>
      <td>
        <div
          data-studio-chrome=""
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            flexWrap: "wrap",
          })}
        >
          <StudioSelect
            label={`Style <${props.element}> reads`}
            value={attached() ?? ""}
            items={names().map((style) => ({ value: style, label: style }))}
            onPick={(value) => repoint(value)}
          />
          <code class={ui({ textStyle: "code" })}>type-{attached() ?? "—"}</code>
        </div>
      </td>
    </tr>
  );
}
