import { icon } from "spin/icons";
import { createMemo, For, Show } from "solid-js";
import type { JSX } from "solid-js";
import ValueInput from "../components/demos/ValueInput.tsx";
import LinkToggle from "../components/demos/LinkToggle.tsx";
import { WorkbenchShell, type WorkbenchTab } from "../components/WorkbenchShell.tsx";
import { Frame, Section, TokenLine } from "../components/Concern.tsx";
import { actingColour, tokenValue } from "../lib/overview.ts";
import { borderUtilityOf, groupTokens } from "../lib/tokens.ts";
import type { TokenRow } from "../lib/tokens.ts";
import { activeMode, activeTree, projectTopology, activeThemeWritable } from "../lib/store.ts";
import { editToken } from "../lib/editing.ts";
import { createLockstep, type Lockstep } from "../lib/lockstep.ts";
import { TokenGroupNav } from "./themes.tsx";
import { cx, ui, mul } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { badge, button } from "@spinjs/primitives";

const JUMP_LINK = ui({
  display: "flex",
  minWidth: 0,
  borderRadius: tokens.radius.sm,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
  textStyle: "caption",
  color: tokens.color.text_muted,
  textDecorationLine: "none",
  states: { hover: { backgroundColor: tokens.color.surface_sunken } },
});
const FAMILY_LINKS: readonly (readonly [id: string, label: string])[] = [
  ["style-radius", "Radius"],
  ["style-elevation", "Elevation"],
  ["style-borders", "Borders"],
  ["style-focus", "Focus"],
  ["style-opacity", "Opacity"],
  ["style-z-index", "Z-Index"],
  ["style-gradients", "Gradients"],
];
/** Style — the values that shape a surface, from its corners to its layers. */

/** `radius.md` → `md`, the suffix the matching utility spends. */
function suffixOf(path: string): string {
  return path.split(".").slice(1).join("-");
}

/** The step's own name: the last segment of its path. */
function stepOf(path: string): string {
  return path.split(".").pop() ?? path;
}

export default function StylePage() {
  const group = (prefixes: string[][]): TokenRow[] =>
    groupTokens(activeTree(), prefixes, activeMode());
  const radii = createLockstep(() => group([["radius"]]), "radius");
  const shadows = createMemo(() => group([["shadow"]]));
  const layers = createMemo(() => group([["z-index"]]));
  const opacities = createMemo(() => group([["opacity"]]));
  const borders = createMemo(() => group([["border"]]));
  /**
   * The edges the theme spells in one token.
   *
   * A border token carries a width, a style and a colour at once, so it is
   * not a width on its own: the widths below are the ladder, and these are
   * the edges a theme draws with them.
   */
  const borderComposites = createMemo(() => borders().filter((row) => row.type === "border"));
  const borderWidths = createMemo(() =>
    borders().filter((row) => row.type !== "border" && !row.path.startsWith("border.style.")),
  );
  const borderStyles = createMemo(() =>
    borders().filter(
      (row) => row.path.startsWith("border.style.") && !row.path.startsWith("border.style.none."),
    ),
  );
  /** The fills the theme spells in one token. */
  const gradients = createMemo(() => group([["gradient"]]));
  const focuses = createMemo(() => group([["focus"]]));
  /**
   * The theme's own value for a colour, in the mode being shown.
   *
   * The specimens are painted with the value rather than with a utility: a
   * specimen shows the theme's colour, and a utility paints whatever the
   * studio's own sheet happens to say.
   */
  const colour = (path: string): string | undefined => tokenValue(activeTree(), activeMode(), path);
  const acting = createMemo(() => actingColour(activeTree(), activeMode()));
  const edit = (row: TokenRow, value: string) => editToken(row.path.split("."), value);
  const upstream = () => projectTopology()?.designSystem?.name ?? "upstream";

  const counts = (): JSX.Element => (
    <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Radius</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {radii.rows().length} corners
        </span>
      </li>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Elevation</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {shadows().length} steps
        </span>
      </li>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Borders</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {borderWidths().length} widths · {borderComposites().length} edges
        </span>
      </li>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Focus</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {focuses().length} steps
        </span>
      </li>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Opacity</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {opacities().length} steps
        </span>
      </li>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Z-index</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {layers().length} layers
        </span>
      </li>
      <li
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <span class={ui({ textStyle: "caption" })}>Gradients</span>
        <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
          {gradients().length} fills
        </span>
      </li>
    </ul>
  );

  const jumps = (): JSX.Element => (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
        Jump to a family
      </span>
      <For each={FAMILY_LINKS}>
        {([id, label]) => (
          <a href={`#${id}`} class={JUMP_LINK}>
            {label}
          </a>
        )}
      </For>
    </div>
  );

  const readOnly = (): JSX.Element => (
    <Show when={!activeThemeWritable()}>
      <div
        class={ui({
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_sunken,
          padding: tokens.spacing[2],
          textStyle: "caption",
          color: tokens.color.text_muted,
        })}
        data-testid="upstream-readonly-notice"
      >
        Upstream tokens from {upstream()} are read-only here.
      </div>
    </Show>
  );

  const tabs: readonly WorkbenchTab[] = [
    {
      id: "overview",
      label: "Overview",
      icon: icon("shapes"),
      content: () => (
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
          {readOnly()}
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <h2 class={ui({ textStyle: "title" })}>Active shape</h2>
            <p class={ui({ color: tokens.color.text_muted })}>
              Radius and elevation lead the stage. The rest unfold below when you need them.
            </p>
          </div>
          {counts()}
          {jumps()}
        </div>
      ),
    },
    {
      id: "inspector",
      label: "Inspector",
      icon: icon("sliders-horizontal"),
      content: () => (
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
          {readOnly()}
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <h2 class={ui({ textStyle: "title" })}>Shape inspector</h2>
            <p class={ui({ color: tokens.color.text_muted })}>
              Each family on the stage shows every step at once. Edit a value in its row; the
              specimen repaints as you type.
            </p>
          </div>
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[2],
              borderTopWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              paddingTop: tokens.spacing[3],
            })}
          >
            <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
              Edge &amp; ring
            </span>
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              {borderStyles().length} border styles · {focuses().length} focus steps ·{" "}
              {layers().length} layers
            </span>
          </div>
          {counts()}
          {jumps()}
        </div>
      ),
    },
  ];

  return (
    <WorkbenchShell
      leftTitle="Token groups"
      rightTitle="Shape context"
      showViewportBar={true}
      left={<TokenGroupNav />}
      rightTabs={tabs}
    >
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[8],
          minWidth: 0,
        })}
      >
        <header
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[2],
            borderBottomWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            paddingBottom: tokens.spacing[3],
          })}
        >
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <h1 class={ui({ textStyle: "display" })}>Style</h1>
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <badge class={cx(badge({ tone: "primary" }), ui({ flexShrink: 0 }))}>
                {activeMode()}
              </badge>
              <Show when={!activeThemeWritable()}>
                <badge
                  class={cx(badge({ tone: "neutral" }), ui({ flexShrink: 0 }))}
                  data-testid="upstream-readonly"
                >
                  App → {upstream()} · read-only
                </badge>
              </Show>
            </div>
          </div>
          <p class={ui({ color: tokens.color.text_muted })}>
            The dials that shape a surface: corners and lift first, then the edges, rings, and
            layers that finish it.
          </p>
        </header>

        <div id="style-radius">
          <Family
            title="Radius"
            fact={`${radii.rows().length} corners`}
            info="Corner radii scale proportionally while linked; radius.full stays pinned as a pill."
            rows={radii.rows()}
            prefix="rounded"
            onEdit={(row, value) => radii.commit(row.path, value)}
            family={radii}
            specimenOf={(row) => (
              <div
                class={ui({
                  backgroundColor: tokens.color.surface_sunken,
                  borderRadius:
                    stepOf(row.path) === "none"
                      ? tokens.radius.none
                      : stepOf(row.path) === "sm"
                        ? tokens.radius.sm
                        : stepOf(row.path) === "md"
                          ? tokens.radius.md
                          : stepOf(row.path) === "lg"
                            ? tokens.radius.lg
                            : stepOf(row.path) === "full"
                              ? tokens.radius.full
                              : stepOf(row.path) === "control"
                                ? tokens.radius.control
                                : stepOf(row.path) === "surface"
                                  ? tokens.radius.surface
                                  : stepOf(row.path) === "badge"
                                    ? tokens.radius.badge
                                    : tokens.radius.md,
                })}
                style={{
                  width: stepOf(row.path) === "full" ? "3rem" : "1.75rem",
                  height: "1.25rem",
                  border: `2px solid ${acting() ?? "currentColor"}`,
                }}
              />
            )}
            figure={
              <RadiusFigure
                rows={radii.rows()}
                fill={acting()}
                shownOf={(row) => radii.shown(row.path, row.value)}
              />
            }
          />
        </div>

        <div id="style-elevation">
          <Family
            title="Elevation"
            fact={`${shadows().length} steps`}
            info="Box shadows rendered on raised surface cards over a sunken stage. Use ArrowUp/ArrowDown in x, y, blur, or spread to step by 1px."
            rows={shadows()}
            prefix="shadow"
            onEdit={edit}
            figure={<LiftFigure rows={shadows()} />}
          />
        </div>

        <details class={ui({ padding: tokens.spacing[4] })} id="style-borders">
          <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
            Borders
            <span
              class={ui({
                marginInlineStart: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              {borderWidths().length} widths · {borderComposites().length} composites ·{" "}
              {borderStyles().length} styles
            </span>
          </summary>
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[8],
              paddingTop: tokens.spacing[4],
            })}
          >
            <Family
              title="Border widths"
              fact={`${borderWidths().length} widths`}
              rows={borderWidths()}
              prefix="border"
              utilityOf={(row) => borderUtilityOf(row.path)}
              onEdit={edit}
              figure={<BorderFigure rows={borderWidths()} fill={acting()} />}
            />
            <Show when={borderComposites().length > 0}>
              <Section title="Composite borders" fact={`${borderComposites().length} edges`}>
                <Frame class={ui({ padding: tokens.spacing[3] })}>
                  <ul class={ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}>
                    <For each={borderComposites()}>
                      {(row) => (
                        <TokenLine
                          path={row.path}
                          specimen={
                            <div
                              class={ui({
                                height: tokens.spacing[6],
                                width: tokens.spacing[24],
                                borderRadius: tokens.radius.sm,
                                backgroundColor: tokens.color.surface_sunken,
                              })}
                              style={{ border: `var(${row.variable})` }}
                            />
                          }
                          editor={
                            <ValueInput
                              value={row.value}
                              type={row.type}
                              onCommit={(value) => edit(row, value)}
                              variable={row.variable}
                              label={row.path}
                            />
                          }
                        />
                      )}
                    </For>
                  </ul>
                </Frame>
              </Section>
            </Show>
            <Show when={borderStyles().length > 0}>
              <Section title="Border styles" fact={`${borderStyles().length} rules`}>
                <Frame class={ui({ padding: tokens.spacing[3] })}>
                  <ul class={ui({ display: "flex", flexDirection: "column" })}>
                    <For each={borderStyles()}>
                      {(row) => (
                        <TokenLine
                          path={row.path}
                          editor={
                            <ValueInput
                              value={row.value}
                              type={row.type}
                              onCommit={(value) => edit(row, value)}
                              variable={row.variable}
                              label={row.path}
                            />
                          }
                        />
                      )}
                    </For>
                  </ul>
                </Frame>
              </Section>
            </Show>
          </div>
        </details>

        <details class={ui({ padding: tokens.spacing[4] })} id="style-focus">
          <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
            Focus
            <span
              class={ui({
                marginInlineStart: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              {focuses().length} steps · ring thickness and offset
            </span>
          </summary>
          <div class={ui({ paddingTop: tokens.spacing[4] })}>
            <Family
              title="Focus"
              fact={`${focuses().length} steps`}
              info="Focus ring thickness and offset shared across interactive controls."
              rows={focuses()}
              prefix="focus"
              onEdit={edit}
              figure={<FocusFigure rows={focuses()} ring={colour("color.focus-ring")} />}
            />
          </div>
        </details>

        <details class={ui({ padding: tokens.spacing[4] })} id="style-opacity">
          <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
            Opacity
            <span
              class={ui({
                marginInlineStart: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              {opacities().length} steps
            </span>
          </summary>
          <div class={ui({ paddingTop: tokens.spacing[4] })}>
            <Family
              title="Opacity"
              fact={`${opacities().length} steps`}
              rows={opacities()}
              prefix="opacity"
              utilityOf={(row) => `opacity-${suffixOf(row.path)}`}
              onEdit={edit}
              figure={<OpacityFigure rows={opacities()} fill={acting()} />}
            />
          </div>
        </details>

        <details class={ui({ padding: tokens.spacing[4] })} id="style-z-index">
          <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
            Z-Index
            <span
              class={ui({
                marginInlineStart: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              {layers().length} layers · order, not a ratio
            </span>
          </summary>
          <div class={ui({ paddingTop: tokens.spacing[4] })}>
            <Family
              title="Stack order"
              fact={`${layers().length} layers`}
              info="Cascading z-index layers; higher values stack in front of lower ones."
              rows={layers()}
              prefix="z"
              onEdit={edit}
              utilityOf={(row) => `z-${suffixOf(row.path)}`}
              figure={<StackFigure rows={layers()} />}
            />
          </div>
        </details>

        <details class={ui({ padding: tokens.spacing[4] })} id="style-gradients">
          <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
            Gradients
            <span
              class={ui({
                marginInlineStart: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              {gradients().length} fills
            </span>
          </summary>
          <Show when={gradients().length > 0}>
            <div class={ui({ paddingTop: tokens.spacing[4] })}>
              <Section title="Gradient" fact={`${gradients().length} fills`}>
                <Frame class={ui({ padding: tokens.spacing[3] })}>
                  <ul class={ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}>
                    <For each={gradients()}>
                      {(row) => (
                        <TokenLine
                          path={row.path}
                          specimen={
                            <div
                              class={ui({
                                height: tokens.spacing[6],
                                width: tokens.spacing[24],
                                borderRadius: tokens.radius.sm,
                                borderWidth: tokens.border.width,
                                borderStyle: "solid",
                                borderColor: tokens.color.border,
                              })}
                              style={{ background: `var(${row.variable})` }}
                            />
                          }
                          editor={
                            <ValueInput
                              value={row.value}
                              type={row.type}
                              onCommit={(value) => edit(row, value)}
                              variable={row.variable}
                              label={row.path}
                            />
                          }
                        />
                      )}
                    </For>
                  </ul>
                </Frame>
              </Section>
            </div>
          </Show>
        </details>
      </div>
    </WorkbenchShell>
  );
}

function Family(props: {
  title: string;
  fact: string;
  info?: string;
  /** The figure: every step of the family, at once. */
  figure: JSX.Element;
  rows: readonly TokenRow[];
  /** The utility prefix this family spends, so the label matches the specimen. */
  prefix: string;
  onEdit: (row: TokenRow, value: string) => boolean;
  /** Maps a row to the utility name an author writes, when it is not the prefix. */
  utilityOf?: (row: TokenRow) => string;
  /** Optional inline specimen rendered inside each token row. */
  specimenOf?: (row: TokenRow) => JSX.Element;
  /**
   * Present only for a family whose values are a scale: rows move in
   * lockstep while linked, and the family takes the drag's preview itself.
   */
  family?: Lockstep;
}) {
  const family = props.family;
  return (
    <Section
      title={props.title}
      fact={props.fact}
      info={props.info}
      aside={
        <Show when={family}>
          {(active) => <LinkToggle group={active().name} ratio={active().activeRatio()} />}
        </Show>
      }
    >
      <Show
        when={props.rows.length > 0}
        fallback={
          <p class={ui({ color: tokens.color.text_muted })}>
            This theme declares none of these yet.
          </p>
        }
      >
        <Frame class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
          <div
            data-studio-specimen=""
            class={ui({
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface_sunken,
              padding: tokens.spacing[4],
            })}
          >
            {props.figure}
          </div>
          <ul class={ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}>
            <For each={props.rows}>
              {(row) => (
                <TokenLine
                  path={row.path}
                  utility={
                    props.utilityOf === undefined
                      ? `${props.prefix}-${suffixOf(row.path)}`
                      : props.utilityOf(row)
                  }
                  specimen={props.specimenOf?.(row)}
                  editor={
                    <ValueInput
                      value={row.value}
                      type={row.type}
                      onCommit={(value) => props.onEdit(row, value)}
                      group={props.rows.map((r) => r.value)}
                      variable={row.variable}
                      label={row.path}
                      onPreview={
                        family === undefined
                          ? undefined
                          : (value) => family.preview(row.path, value)
                      }
                      onCancel={family?.abandon}
                      proposed={family?.shown(row.path, row.value)}
                    />
                  }
                />
              )}
            </For>
          </ul>
        </Frame>
      </Show>
    </Section>
  );
}

function RadiusFigure(props: {
  rows: readonly TokenRow[];
  fill: string | undefined;
  shownOf: (row: TokenRow) => string;
}) {
  return (
    <div
      class={ui({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacing[4] })}
    >
      <For each={props.rows}>
        {(row) => {
          const isFull = () => stepOf(row.path) === "full";
          return (
            <figure
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
                flex: 1,
                alignItems: "center",
              })}
              style={{ "min-width": "5rem" }}
            >
              <div
                class={ui({
                  display: "flex",
                  width: "full",
                  alignItems: "center",
                  justifyContent: "center",
                })}
                style={{ height: "3.5rem" }}
              >
                <div
                  class={ui({
                    backgroundColor: tokens.color.surface,
                    borderRadius:
                      stepOf(row.path) === "none"
                        ? tokens.radius.none
                        : stepOf(row.path) === "sm"
                          ? tokens.radius.sm
                          : stepOf(row.path) === "md"
                            ? tokens.radius.md
                            : stepOf(row.path) === "lg"
                              ? tokens.radius.lg
                              : stepOf(row.path) === "full"
                                ? tokens.radius.full
                                : stepOf(row.path) === "control"
                                  ? tokens.radius.control
                                  : stepOf(row.path) === "surface"
                                    ? tokens.radius.surface
                                    : stepOf(row.path) === "badge"
                                      ? tokens.radius.badge
                                      : tokens.radius.md,
                  })}
                  style={{
                    width: isFull() ? "5.5rem" : "3.25rem",
                    height: isFull() ? "2.25rem" : "3.25rem",
                    border: `2px solid ${props.fill ?? "currentColor"}`,
                    background: props.fill
                      ? `color-mix(in oklab, ${props.fill} 16%, transparent)`
                      : undefined,
                  }}
                />
              </div>
              <figcaption
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  alignItems: "center",
                  textAlign: "center",
                })}
              >
                <span class={ui({ textStyle: "code" })}>{stepOf(row.path)}</span>
                <span
                  class={ui({
                    textStyle: "code",
                    color: tokens.color.text_muted,
                    fontVariantNumeric: "tabular-nums",
                  })}
                >
                  {props.shownOf(row)}
                </span>
              </figcaption>
            </figure>
          );
        }}
      </For>
    </div>
  );
}

function LiftFigure(props: { rows: readonly TokenRow[] }) {
  return (
    <div
      class={ui({
        display: "grid",
        gridTemplateColumns: { base: 2, sm: 4 },
        gap: tokens.spacing[5],
      })}
    >
      <For each={props.rows}>
        {(row) => (
          <figure
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[1],
              alignItems: "center",
            })}
          >
            <div
              class={ui({
                display: "flex",
                width: "full",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: tokens.spacing[1],
                borderRadius: tokens.radius.lg,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
                padding: tokens.spacing[3],
              })}
              style={{
                "min-height": "4.75rem",
                "box-shadow": `var(${row.variable})`,
              }}
            >
              <span class={ui({ textStyle: "code" })}>{stepOf(row.path)}</span>
              <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                shadow-{suffixOf(row.path)}
              </span>
            </div>
          </figure>
        )}
      </For>
    </div>
  );
}

function StackFigure(props: { rows: readonly TokenRow[] }) {
  const winner = () => {
    let best: TokenRow | undefined;
    for (const row of props.rows) {
      const value = Number(row.value);
      if (best === undefined) {
        best = row;
        continue;
      }
      if (Number.isFinite(value) && value > Number(best.value)) best = row;
    }
    return best?.path;
  };

  return (
    <div
      data-spin-preview=""
      class={ui({ position: "relative", width: "full" })}
      style={{
        height: `${Math.max(7, props.rows.length * 1.75 + 2.25)}rem`,
      }}
    >
      <For each={props.rows}>
        {(row, index) => {
          const isWinner = () => row.path === winner();
          const leftPct = () =>
            props.rows.length > 1 ? (index() / (props.rows.length - 1)) * 40 : 0;
          return (
            <div
              class={cx(
                ui({
                  position: "absolute",
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  paddingInline: tokens.spacing[3],
                  paddingBlock: tokens.spacing[2],
                  boxShadow: tokens.shadow.sm,
                }),
                isWinner()
                  ? ui({
                      backgroundColor: tokens.color.primary,
                      color: tokens.color.on_primary,
                    })
                  : ui({ backgroundColor: tokens.color.surface_raised }),
              )}
              style={{
                top: `${index() * 28}px`,
                left: `${leftPct()}%`,
                width: "60%",
                height: "3.75rem",
                "z-index": `var(${row.variable})`,
              }}
            >
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[2],
                })}
              >
                <span
                  class={cx(
                    ui({
                      textStyle: "code",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }),
                    isWinner() ? ui({ color: tokens.color.on_primary }) : null,
                  )}
                >
                  {stepOf(row.path)}
                </span>
                <span
                  class={ui({
                    textStyle: "code",
                    fontVariantNumeric: "tabular-nums",
                    color: isWinner() ? tokens.color.on_primary : tokens.color.text_muted,
                  })}
                >
                  {row.value}
                </span>
              </div>
            </div>
          );
        }}
      </For>
    </div>
  );
}

function OpacityFigure(props: { rows: readonly TokenRow[]; fill: string | undefined }) {
  return (
    <div
      class={ui({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacing[3] })}
    >
      <For each={props.rows}>
        {(row) => {
          const pct = () => {
            const n = Number(row.value);
            return Number.isFinite(n) ? `${Math.round(n * 100)}%` : row.value;
          };
          return (
            <figure
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
                flex: 1,
                alignItems: "center",
              })}
              style={{ "min-width": "4rem" }}
            >
              <div
                class={ui({
                  height: tokens.spacing[12],
                  width: "full",
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[1],
                })}
                style={{ height: "3rem" }}
              >
                <div
                  class={ui({ height: "full", width: "full", borderRadius: tokens.radius.sm })}
                  style={{
                    background: props.fill,
                    opacity: `var(${row.variable})`,
                  }}
                />
              </div>
              <figcaption
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  alignItems: "center",
                  textAlign: "center",
                })}
              >
                <span class={ui({ textStyle: "code" })}>{stepOf(row.path)}</span>
                <span
                  class={ui({
                    textStyle: "code",
                    color: tokens.color.text_muted,
                    fontVariantNumeric: "tabular-nums",
                  })}
                >
                  {pct()}
                </span>
              </figcaption>
            </figure>
          );
        }}
      </For>
    </div>
  );
}

function BorderFigure(props: { rows: readonly TokenRow[]; fill: string | undefined }) {
  return (
    <div
      class={ui({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacing[4] })}
    >
      <For each={props.rows}>
        {(row) => (
          <figure
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[1],
              flex: 1,
              alignItems: "center",
            })}
            style={{ "min-width": "5.5rem" }}
          >
            <div
              class={ui({
                height: tokens.spacing[12],
                width: "full",
                borderRadius: tokens.radius.md,
                borderStyle: "solid",
                backgroundColor: tokens.color.surface,
              })}
              style={{
                height: "3.25rem",
                "border-width": `var(${row.variable})`,
                "border-color": props.fill,
              }}
            />
            <figcaption
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
                alignItems: "center",
                textAlign: "center",
              })}
            >
              <span class={ui({ textStyle: "code" })}>{stepOf(row.path)}</span>
              <span
                class={ui({
                  textStyle: "code",
                  color: tokens.color.text_muted,
                  fontVariantNumeric: "tabular-nums",
                })}
              >
                {row.value}
              </span>
            </figcaption>
          </figure>
        )}
      </For>
    </div>
  );
}

function FocusFigure(props: { rows: readonly TokenRow[]; ring: string | undefined }) {
  return (
    <div
      class={ui({ display: "flex", flexWrap: "wrap", alignItems: "end", gap: tokens.spacing[4] })}
    >
      <For each={props.rows}>
        {(row) => (
          <figure
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[1],
              flex: 1,
              alignItems: "center",
            })}
            style={{ "min-width": "7rem" }}
          >
            <div
              class={ui({
                display: "flex",
                height: tokens.spacing[12],
                width: "full",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
              })}
              style={{ height: "3.25rem" }}
            >
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                style={{
                  outline: `var(--focus-width, 2px) solid ${props.ring ?? "transparent"}`,
                  "outline-offset": row.path.endsWith("offset")
                    ? `var(${row.variable}, 2px)`
                    : "0px",
                }}
              >
                focus
              </button>
            </div>
            <figcaption
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[1],
                alignItems: "center",
                textAlign: "center",
              })}
            >
              <span class={ui({ textStyle: "code" })}>{stepOf(row.path)}</span>
              <span
                class={ui({
                  textStyle: "code",
                  color: tokens.color.text_muted,
                  fontVariantNumeric: "tabular-nums",
                })}
              >
                {row.value}
              </span>
            </figcaption>
          </figure>
        )}
      </For>
    </div>
  );
}
