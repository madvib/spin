import { icon } from "spin/icons";
import { createEffect, createMemo, createSignal, For, Show, type JSX } from "solid-js";

import { ColorField } from "../components/ColorField.tsx";
import { ReferencePicker } from "../components/ReferencePicker.tsx";
import { WorkbenchShell, type WorkbenchTab } from "../components/WorkbenchShell.tsx";
import { contrastRatio, generateScale, toHex } from "@spinjs/theme";
import {
  activeMode,
  activeModes,
  activeTree,
  lastRefusal,
  projectTopology,
  activeThemeWritable,
  refusalFor,
  setActiveMode,
  themeText,
} from "../lib/store.ts";
import { editToken } from "../lib/editing.ts";
import { type MeasuredFloor, measureFloors } from "../lib/floors.ts";
import {
  colorRoles,
  colorTargets,
  contrastInk,
  FAMILIES,
  FAMILY_TITLES,
  familyCards,
  humanName,
  neutralRamp,
  pairedFillPath,
  pairedInkPath,
  type Role,
  type RoleCard,
  roleKind,
  type RoleValue,
  stepConsumers,
  type Target,
} from "../lib/colors.ts";
import { Section } from "../components/Concern.tsx";
import { tokenValue } from "../lib/overview.ts";
import { TokenGroupNav } from "./themes.tsx";
import { cx, em, mix, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { badge, button, swatch, table } from "@spinjs/primitives";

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

/** The shell owns its tab signal; use its own tab control to reach the inspector. */
function showInspector(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>(
    '[role="tablist"][aria-label="Context"] [role="tab"]',
  );
  for (const tab of tabs) {
    if ((tab.textContent ?? "").trim().startsWith("Inspector")) tab.click();
  }
}

/** Where a slot's commit lands: the authored `$value` when the slot is the
 * base slot, otherwise that mode's `$modes` restatement. */
function commitSlot(role: Role, slot: "light" | "dark"): "base" | "light" | "dark" {
  if (slot !== role.baseSlot) return slot;
  return "base";
}

function slotOf(role: Role | null | undefined, mode: string): RoleValue | null {
  if (!role) return null;
  return mode === "dark" ? (role.dark ?? role.base) : (role.light ?? role.base);
}

function opaqueHex(hex: string | null | undefined): string | null {
  if (!hex) return null;
  return hex.length === 9 && hex.startsWith("#") ? hex.slice(0, 7) : hex;
}

function safeInk(
  preferredHex: string | null | undefined,
  bgHex: string | null | undefined,
): string | undefined {
  const bg = opaqueHex(bgHex);
  const fg = opaqueHex(preferredHex);
  if (!bg) return undefined;
  if (fg && contrastRatio(fg, bg) >= 4.55) {
    return fg;
  }
  return contrastInk(bg);
}

export default function ColorsPage() {
  const tree = createMemo(() => activeTree());
  const mode = createMemo(() => activeMode());
  const modes = createMemo(() => activeModes());
  const roles = createMemo(() => colorRoles(tree(), modes()));
  const floors = createMemo(() => measureFloors(themeText(), mode()));
  const targets = createMemo(() => colorTargets(tree(), mode()));
  const [editing, setEditing] = createSignal("");
  const failing = createMemo(() => floors().filter((floor) => floor.ratio < floor.min).length);
  const upstream = () => projectTopology()?.designSystem?.name ?? "upstream";

  /** The role the inspector holds: the one pressed, or the first the theme has. */
  const editingRole = createMemo(() => {
    const all = roles();
    return all.find((role) => role.path === editing()) ?? all[0];
  });

  let picker: HTMLDivElement | undefined;

  function select(path: string): void {
    setEditing(path);
    picker?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const inspector = (): JSX.Element => (
    <div
      ref={picker}
      class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}
    >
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
      <RolePicker
        role={editingRole()}
        allRoles={roles()}
        mode={mode()}
        floors={floors()}
        targets={targets()}
        onSelectRole={select}
      />
    </div>
  );

  const tabs = (): readonly WorkbenchTab[] => [
    {
      id: "inspector",
      label: "Inspector",
      icon: icon("sliders-horizontal"),
      content: inspector,
    },
    {
      id: "contrast",
      label: "Contrast",
      icon: icon("contrast"),
      badge: failing() > 0 ? failing() : undefined,
      content: () => (
        <ContrastTable
          floors={floors()}
          onPick={(path) => {
            select(path);
            showInspector();
          }}
        />
      ),
    },
  ];

  return (
    <WorkbenchShell
      leftTitle="Token groups"
      rightTitle="Color context"
      showViewportBar={true}
      left={
        <TokenGroupNav
          extra={
            <For each={FAMILIES}>
              {(family) => (
                <a href={`#color-${family}`} class={JUMP_LINK}>
                  {FAMILY_TITLES[family]}
                </a>
              )}
            </For>
          }
        />
      }
      rightTabs={tabs()}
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
            <h1 class={ui({ textStyle: "display" })}>Colors</h1>
            <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
              <badge class={cx(badge({ tone: "primary" }), ui({ flexShrink: 0 }))}>{mode()}</badge>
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
            Role cards paint real UI. Pick a role to edit it in the inspector; the contrast tab
            jumps back to the role behind any failing pair.
          </p>
        </header>

        <InUse />

        <For each={FAMILIES}>
          {(family, index) => {
            const cards = createMemo(() => familyCards(roles(), family));
            return (
              <Section
                id={`color-${family}`}
                title={FAMILY_TITLES[family]}
                fact={index() === 0 ? mode() : `${cards().length} cards`}
              >
                <div
                  class={ui({
                    display: "grid",
                    gap: tokens.spacing[3],
                    gridTemplateColumns: { sm: 2 },
                  })}
                >
                  <For each={cards()}>
                    {(card) => (
                      <RoleCardView
                        card={card}
                        mode={mode()}
                        floors={floors()}
                        selectedPath={editingRole()?.path ?? ""}
                        onPick={select}
                      />
                    )}
                  </For>
                </div>
              </Section>
            );
          }}
        </For>

        <Ramp />
      </div>
    </WorkbenchShell>
  );
}

/** Every contract floor, measured in the mode on stage. */
function ContrastTable(props: {
  floors: readonly MeasuredFloor[];
  onPick: (path: string) => void;
}) {
  const level = (min: number): string => (min >= 7 ? "AAA" : min >= 4.5 ? "AA" : "AA large");
  return (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] })}>
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <h2 class={ui({ textStyle: "title" })}>Contrast floors</h2>
        <p class={ui({ color: tokens.color.text_muted })}>
          Select a pair to edit the role it reads in the Inspector.
        </p>
      </div>
      <Show
        when={props.floors.length > 0}
        fallback={<p class={ui({ color: tokens.color.text_muted })}>No floors to measure yet.</p>}
      >
        <div
          class={ui({
            width: "full",
            maxWidth: "full",
            overflowX: "auto",
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface,
            textAlign: "left",
            textStyle: "caption",
          })}
        >
          <table
            class={cx(table({}), ui({ margin: 0, width: "full", borderCollapse: "collapse", textAlign: "left" }))}
          >
            <thead>
              <tr
                class={ui({
                  borderBottomWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  color: tokens.color.text_muted,
                })}
              >
                <th class={ui({ whiteSpace: "nowrap" })}>Pair</th>
                <th class={ui({ whiteSpace: "nowrap" })}>Ratio</th>
                <th class={ui({ whiteSpace: "nowrap" })}>Level</th>
                <th class={ui({ whiteSpace: "nowrap" })}>Status</th>
              </tr>
            </thead>
            <tbody>
              <For each={props.floors}>
                {(floor) => {
                  const holds = () => floor.ratio >= floor.min;
                  return (
                    <tr
                      class={ui({
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        states: {
                          last: {
                            borderBottomWidth: 0,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                          },
                        },
                      })}
                    >
                      <td>
                        <button
                          type="button"
                          class={cx(
                            button({ tone: "bare" }),
                            ui({ cursor: "pointer", padding: 0, textAlign: "left" }),
                          )}
                          title={`Edit ${humanName(floor.fg)}`}
                          aria-label={`Edit ${humanName(floor.fg)} on ${humanName(floor.bg)}`}
                          onClick={() => props.onPick(floor.fg)}
                        >
                          {humanName(floor.fg)} on {humanName(floor.bg)}
                        </button>
                      </td>
                      <td
                        class={ui({
                          whiteSpace: "nowrap",
                          textStyle: "code",
                          fontVariantNumeric: "tabular-nums",
                        })}
                      >
                        {floor.ratio.toFixed(2)}:1 / {floor.min}:1
                      </td>
                      <td class={ui({ whiteSpace: "nowrap" })}>{level(floor.min)}</td>
                      <td
                        class={cx(
                          ui({ whiteSpace: "nowrap", textStyle: "caption-emphasized" }),
                          holds()
                            ? ui({ color: tokens.color.text_muted })
                            : ui({ color: tokens.color.semantic.error }),
                        )}
                      >
                        {holds() ? "Pass" : "Fail"}
                      </td>
                    </tr>
                  );
                }}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </div>
  );
}

/**
 * The right-hand inspector: edits the selected role, lets paired Fill/Ink
 * roles flip in one click, and shows live contrast pairs with 1-click fixes.
 */
function RolePicker(props: {
  role: Role | undefined;
  allRoles: readonly Role[];
  mode: string;
  floors: readonly MeasuredFloor[];
  targets: readonly Target[];
  onSelectRole: (path: string) => void;
}) {
  const partnerRole = createMemo<Role | null>(() => {
    const role = props.role;
    if (!role) return null;
    const partnerPath = pairedInkPath(role.path) ?? pairedFillPath(role.path);
    if (!partnerPath) return null;
    return props.allRoles.find((r) => r.path === partnerPath) ?? null;
  });

  const fillAndInk = createMemo<{ fill: Role; ink: Role } | null>(() => {
    const role = props.role;
    const partner = partnerRole();
    if (!role || !partner) return null;
    return roleKind(role.path) === "on-ink"
      ? { fill: partner, ink: role }
      : { fill: role, ink: partner };
  });

  const owed = createMemo(() => props.floors.filter((floor) => floor.fg === props.role?.path));
  const carried = createMemo(() => props.floors.filter((floor) => floor.bg === props.role?.path));
  const pairs = createMemo(() => {
    const seen = new Set<string>();
    const list: MeasuredFloor[] = [];
    for (const floor of [...owed(), ...carried()]) {
      const key = `${floor.fg} on ${floor.bg}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(floor);
      }
    }
    return list;
  });

  const current = createMemo(() => slotOf(props.role, props.mode));
  const [fixing, setFixing] = createSignal<string | null>(null);

  createEffect(() => {
    const key = fixing();
    if (key === null) return;
    const floor = pairs().find((f) => `${f.fg} on ${f.bg}` === key);
    if (floor === undefined || floor.ratio >= floor.min) setFixing(null);
  });

  const refusal = createMemo(() => {
    const path = props.role?.path;
    if (!path) return undefined;
    return refusalFor(path) ?? lastRefusal();
  });

  return (
    <Show
      when={props.role}
      fallback={
        <p class={ui({ color: tokens.color.text_muted })}>
          This theme declares no colour roles yet.
        </p>
      }
    >
      {(role) => (
        <div
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_raised,
            padding: tokens.spacing[4],
          })}
          data-testid="color-inspector"
        >
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <div
              class={ui({
                display: "flex",
                alignItems: "center",
                justifyContent: "between",
                gap: tokens.spacing[4],
              })}
            >
              <h2
                class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}
                title={role().path}
              >
                {humanName(role().path)}
              </h2>
              <span
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  textStyle: "code",
                  color: tokens.color.text_muted,
                })}
              >
                <span
                  class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}
                >
                  {role().path}
                </span>
                <CopyButton text={role().path} label={`Copy ${role().path}`} />
              </span>
            </div>

            <Show when={fillAndInk()}>
              {(pair) => {
                const fillHex = () => slotOf(pair().fill, props.mode)?.hex ?? "";
                const inkHex = () => slotOf(pair().ink, props.mode)?.hex ?? "";
                const onFill = () => role().path === pair().fill.path;
                return (
                  <div
                    class={ui({
                      display: "grid",
                      gridTemplateColumns: 2,
                      gap: tokens.spacing[1],
                      borderRadius: tokens.radius.md,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      padding: tokens.spacing[1],
                    })}
                    role="group"
                    aria-label="Paired role target"
                  >
                    <button
                      type="button"
                      class={cx(
                        button({ tone: "bare" }),
                        ui({
                          display: "flex",
                          cursor: "pointer",
                          alignItems: "center",
                          gap: tokens.spacing[2],
                          borderRadius: tokens.radius.sm,
                          paddingInline: tokens.spacing[2],
                          paddingBlock: tokens.spacing[1],
                          textAlign: "left",
                          textStyle: "caption-emphasized",
                        }),
                        onFill()
                          ? ui({
                              backgroundColor: tokens.color.surface_raised,
                              boxShadow: tokens.shadow.sm,
                            })
                          : ui({ color: tokens.color.text_muted }),
                      )}
                      onClick={() => props.onSelectRole(pair().fill.path)}
                    >
                      <swatch
                        class={swatch({ size: "sm" })}
                        style={{ "--swatch": fillHex() }}
                        aria-hidden="true"
                      />
                      <span
                        class={ui({
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        })}
                      >
                        Fill · {humanName(pair().fill.path)}
                      </span>
                    </button>
                    <button
                      type="button"
                      class={cx(
                        button({ tone: "bare" }),
                        ui({
                          display: "flex",
                          cursor: "pointer",
                          alignItems: "center",
                          gap: tokens.spacing[2],
                          borderRadius: tokens.radius.sm,
                          paddingInline: tokens.spacing[2],
                          paddingBlock: tokens.spacing[1],
                          textAlign: "left",
                          textStyle: "caption-emphasized",
                        }),
                        !onFill()
                          ? ui({
                              backgroundColor: tokens.color.surface_raised,
                              boxShadow: tokens.shadow.sm,
                            })
                          : ui({ color: tokens.color.text_muted }),
                      )}
                      onClick={() => props.onSelectRole(pair().ink.path)}
                    >
                      <swatch
                        class={swatch({ size: "sm" })}
                        style={{ "--swatch": inkHex() }}
                        aria-hidden="true"
                      />
                      <span
                        class={ui({
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        })}
                      >
                        Ink · {humanName(pair().ink.path)}
                      </span>
                    </button>
                  </div>
                );
              }}
            </Show>

            <InspectorSpecimen role={role()} mode={props.mode} current={current()} />
          </div>

          <Show when={current()}>
            {(value) => (
              <SlotEditor role={role()} mode={props.mode} value={value()} targets={props.targets} />
            )}
          </Show>

          <Show when={refusal()}>
            {(msg) => (
              <p
                role="alert"
                class={ui({
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.semantic.error,
                  backgroundColor: tokens.color.surface,
                  padding: tokens.spacing[2],
                  color: tokens.color.semantic.error,
                })}
              >
                {msg()}
              </p>
            )}
          </Show>

          <Show when={pairs().length > 0}>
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
                Legibility checks
              </span>
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <For each={pairs()}>
                  {(floor) => (
                    <PairChip
                      floor={floor}
                      mode={props.mode}
                      open={fixing() === `${floor.fg} on ${floor.bg}`}
                      onToggle={() => {
                        const key = `${floor.fg} on ${floor.bg}`;
                        setFixing(fixing() === key ? null : key);
                      }}
                    />
                  )}
                </For>
              </div>
              <Show when={fixing()}>
                {(key) => {
                  const floor = pairs().find((f) => `${f.fg} on ${f.bg}` === key());
                  return (
                    <Show when={floor !== undefined && floor.ratio < floor.min ? floor : undefined}>
                      {(failed) => (
                        <FloorFix
                          floor={failed()}
                          role={role()}
                          mode={props.mode}
                          onClose={() => setFixing(null)}
                        />
                      )}
                    </Show>
                  );
                }}
              </Show>
            </div>
          </Show>
        </div>
      )}
    </Show>
  );
}

/**
 * Compact live specimen inside the inspector showing the selected role on its
 * actual ground without screaming giant hex text.
 */
function InspectorSpecimen(props: { role: Role; mode: string; current: RoleValue | null }) {
  const kind = () => roleKind(props.role.path);
  const hexOf = (path: string): string | null =>
    opaqueHex(toHex(tokenValue(activeTree(), props.mode, path)));
  const surfaceHex = () => hexOf("color.surface") ?? "#ffffff";
  const textHex = () => hexOf("color.text") ?? "#111111";

  const bg = createMemo(() => {
    const k = kind();
    if (k === "ink" || k === "stroke") return surfaceHex();
    if (k === "on-ink") {
      const fill = pairedFillPath(props.role.path);
      return (fill ? hexOf(fill) : null) ?? surfaceHex();
    }
    return opaqueHex(props.current?.hex) ?? surfaceHex();
  });

  const fg = createMemo(() => {
    const k = kind();
    const preferred = (() => {
      if (k === "ink" || k === "on-ink") return props.current?.hex ?? textHex();
      if (k === "stroke" || k === "surface") return textHex();
      const inkPath = pairedInkPath(props.role.path);
      return (inkPath ? hexOf(inkPath) : null) ?? contrastInk(bg());
    })();
    return safeInk(preferred, bg());
  });

  return (
    <div
      class={ui({
        display: "flex",
        alignItems: "center",
        justifyContent: "between",
        gap: tokens.spacing[4],
        borderRadius: tokens.radius.md,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        paddingInline: tokens.spacing[3],
        paddingBlock: tokens.spacing[2],
      })}
      style={{
        background: bg(),
        color: fg(),
        "border-color": kind() === "stroke" ? (props.current?.hex ?? undefined) : undefined,
      }}
    >
      <div
        class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], minWidth: 0 })}
      >
        <span class={ui({ textStyle: "body-emphasized" })}>Aa</span>
        <span
          class={ui({
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textStyle: "caption-emphasized",
          })}
        >
          {humanName(props.role.path)}
        </span>
      </div>
      <Show when={props.current?.reference}>
        {(followed) => (
          <span
            class={ui({
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textStyle: "code",
            })}
            title={`follows ${followed()}`}
          >
            → {humanName(followed())}
          </span>
        )}
      </Show>
    </div>
  );
}

function CopyButton(props: { text: string; label: string }) {
  const [copied, setCopied] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(props.text);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer);
    timer = setTimeout(() => setCopied(false), 1200);
  }
  return (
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
      title={props.text}
      aria-label={props.label}
      onClick={(e) => {
        e.stopPropagation();
        void copy();
      }}
    >
      <Show
        when={copied()}
        fallback={
          <span
            class={cx(
              icon("copy", { size: "sm" }),
              ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }),
            )}
            aria-hidden="true"
          />
        }
      >
        <span
          class={cx(
            icon("check", { size: "sm" }),
            ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }),
          )}
          aria-hidden="true"
        />
      </Show>
    </button>
  );
}

function SlotEditor(props: {
  role: Role;
  mode: string;
  value: RoleValue;
  targets: readonly Target[];
}) {
  const slot = (): "light" | "dark" => (props.mode === "dark" ? "dark" : "light");
  const name = () => humanName(props.role.path);
  function commit(value: string): boolean {
    return editToken(props.role.path.split("."), value, commitSlot(props.role, slot()));
  }
  return (
    <div
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
        borderRadius: tokens.radius.md,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        padding: tokens.spacing[3],
      })}
    >
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
        <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>
          Color
        </span>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[4],
          })}
        >
          <ColorField
            bare
            id={`token-${props.role.path}-${slot()}`}
            label={`${props.role.path} value in ${slot()}`}
            value={props.value.hex ?? "#000000"}
            onCommit={(v) => commit(v)}
          />
          <CopyValue
            value={props.value.hex ?? ""}
            label={`Copy ${name()} value ${props.value.hex ?? ""}`}
          />
        </div>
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
          Theme swatch
        </span>
        <ReferencePicker
          targets={props.targets.filter((t) => t.path !== props.role.path)}
          current={props.value.reference}
          ownHex={props.value.hex ?? ""}
          onPick={(path) => commit(`{${path}}`)}
          onUnlink={() => {
            if (props.value.hex !== null) commit(props.value.hex);
          }}
        />
      </div>
    </div>
  );
}

/**
 * Single labeled hex copy control inside the inspector: quiet mono text + copy icon.
 */
function CopyValue(props: { value: string; label: string }) {
  const [copied, setCopied] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(props.value);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer);
    timer = setTimeout(() => setCopied(false), 1200);
  }
  return (
    <button
      type="button"
      class={cx(
        button({ tone: "bare" }),
        ui({
          position: "relative",
          zIndex: 10,
          display: "inline-flex",
          cursor: "pointer",
          alignItems: "center",
          gap: tokens.spacing[1],
          borderRadius: tokens.radius.sm,
          paddingInline: tokens.spacing[1],
          textStyle: "code",
          states: { hover: { backgroundColor: tokens.color.surface_sunken } },
        }),
      )}
      title={`Copy ${props.value}`}
      aria-label={props.label}
      onClick={(e) => {
        e.stopPropagation();
        void copy();
      }}
    >
      <Show when={copied()} fallback={<span>{props.value}</span>}>
        <span>copied</span>
      </Show>
      <span
        class={cx(
          icon("copy", { size: "sm" }),
          ui({
            display: "inline-block",
            verticalAlign: em(-0.125),
            fontSize: tokens.icon.sm,
            color: tokens.color.text_muted,
          }),
        )}
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * A role card in the family grid.
 *
 * - Fill cards (`Primary`, `Accent`, `Success`, `Disabled`, …) paint the card
 *   with the fill and write the specimen in the actual paired `On *` ink,
 *   including a direct sub-target pill for `On *` and the live contrast badge.
 * - Surface cards (`Surface`, `Surface Raised`, …) wear `Text` and `Text Muted`.
 * - Ink cards (`Text`, `Text Muted`, `Link`) sit on `Surface` so their text
 *   legibility is visible directly.
 * - Stroke cards (`Border`, `Border Strong`, `Focus Ring`) frame a sample box
 *   on `Surface`.
 */
function RoleCardView(props: {
  card: RoleCard;
  mode: string;
  floors: readonly MeasuredFloor[];
  selectedPath: string;
  onPick: (path: string) => void;
}) {
  const role = () => props.card.role;
  const inkRole = () => props.card.ink;
  const kind = () => roleKind(role().path);

  const current = createMemo(() => slotOf(role(), props.mode));
  const inkCurrent = createMemo(() => slotOf(inkRole(), props.mode));

  const selectedFill = () => props.selectedPath === role().path;
  const selectedInk = () => inkRole() !== null && props.selectedPath === inkRole()!.path;
  const selectedAny = () => selectedFill() || selectedInk();

  const hexOf = (path: string): string | null =>
    opaqueHex(toHex(tokenValue(activeTree(), props.mode, path)));
  const surfaceVal = createMemo(() => hexOf("color.surface") ?? "#ffffff");
  const surfaceRaisedVal = createMemo(() => hexOf("color.surface-raised") ?? surfaceVal());
  const textVal = createMemo(() => hexOf("color.text") ?? "#111111");
  const textMutedVal = createMemo(() => hexOf("color.text-muted") ?? textVal());

  const cardBg = createMemo(() => {
    const k = kind();
    if (k === "ink" || k === "stroke") return surfaceVal();
    if (k === "on-ink") {
      const fill = pairedFillPath(role().path);
      return (fill ? hexOf(fill) : null) ?? surfaceVal();
    }
    return opaqueHex(current()?.hex) ?? surfaceVal();
  });

  const cardInk = createMemo(() => {
    const k = kind();
    if (k === "fill") {
      return safeInk(inkCurrent()?.hex, cardBg());
    }
    if (k === "on-ink") {
      return safeInk(current()?.hex, cardBg());
    }
    return safeInk(textVal(), cardBg());
  });

  /** The primary contrast floor this card demonstrates. */
  const primaryFloor = createMemo<MeasuredFloor | null>(() => {
    const ink = inkRole();
    if (ink) {
      const exact = props.floors.find((f) => f.fg === ink.path && f.bg === role().path);
      if (exact) return exact;
    }
    const owed = props.floors.filter((f) => f.fg === role().path);
    if (owed.length > 0) {
      return owed.reduce((a, b) => (a.ratio / a.min < b.ratio / b.min ? a : b));
    }
    const carried = props.floors.filter((f) => f.bg === role().path);
    if (carried.length > 0) {
      return carried.reduce((a, b) => (a.ratio / a.min < b.ratio / b.min ? a : b));
    }
    return null;
  });

  const liveRatio = createMemo<number | null>(() => {
    const f = primaryFloor();
    if (f) return f.ratio;
    const c = current()?.hex;
    if (!c) return null;
    if (kind() === "surface") {
      const t = tokenValue(activeTree(), props.mode, "color.text");
      return t ? contrastRatio(t, c) : null;
    }
    return null;
  });

  const [fixing, setFixing] = createSignal(false);
  createEffect(() => {
    const f = primaryFloor();
    if (!f || f.ratio >= f.min) setFixing(false);
  });

  const name = () => humanName(role().path);
  const other = (): "light" | "dark" | null =>
    props.mode === "dark"
      ? role().light === null
        ? null
        : "light"
      : role().dark === null
        ? null
        : "dark";
  const otherValue = (): string | null => {
    const slot = other();
    if (slot === null) return null;
    const value = slot === "dark" ? role().dark : role().light;
    return value?.hex ?? null;
  };

  return (
    <div
      class={cx(
        ui({
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "between",
          gap: tokens.spacing[3],
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          padding: tokens.spacing[3],
          transitionProperty: "colors",
        }),
        selectedAny()
          ? ui({
              borderColor: tokens.color.primary,
              borderWidth: tokens.border.width_2,
              boxShadow: tokens.shadow.lg,
            })
          : null,
      )}
      style={{
        background: cardBg(),
        color: cardInk(),
      }}
    >
      {/* Whole-card click selects the primary role */}
      <button
        type="button"
        class={cx(
          button({ tone: "bare" }),
          ui({ position: "absolute", inset: 0, zIndex: 0, minWidth: "full", cursor: "pointer" }),
        )}
        title={`Edit ${name()}`}
        aria-label={`Edit ${name()}`}
        aria-current={selectedFill() ? "true" : undefined}
        onClick={() => props.onPick(role().path)}
      />
      {/* Top row: Role Name + Quiet Metadata */}
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <div
          class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], minWidth: 0 })}
        >
          <Show when={kind() === "ink" || kind() === "stroke"}>
            <swatch
              class={cx(swatch({ size: "md" }), ui({ flexShrink: 0 }))}
              style={{ "--swatch": current()?.hex ?? "" }}
              aria-hidden="true"
            />
          </Show>
          <span
            class={ui({
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              textStyle: "body-emphasized",
            })}
            title={role().path}
          >
            {name()}
          </span>
        </div>
        <Show
          when={current()?.reference}
          fallback={
            <span class={ui({ flexShrink: 0, textStyle: "code" })}>{current()?.hex ?? ""}</span>
          }
        >
          {(followed) => (
            <span
              class={ui({
                flexShrink: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textStyle: "code",
              })}
              title={`Follows ${followed()} (${current()?.hex ?? ""})`}
            >
              → {humanName(followed())}
            </span>
          )}
        </Show>
      </div>

      {/* Middle row: Live Legibility Specimen */}
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[2],
          paddingBlock: tokens.spacing[1],
        })}
      >
        <Show when={kind() === "fill"}>
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              minWidth: 0,
            })}
          >
            <span class={ui({ textStyle: "heading" })}>Aa</span>
            <span
              class={ui({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textStyle: "label",
              })}
            >
              {inkRole() ? `${humanName(inkRole()!.path)} ink` : "Sample text"}
            </span>
          </div>
        </Show>

        <Show when={kind() === "surface"}>
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[1],
              minWidth: 0,
            })}
          >
            <span
              class={ui({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textStyle: "body-emphasized",
              })}
              style={{ color: safeInk(textVal(), cardBg()) }}
            >
              Aa — Text on {name()}
            </span>
            <span
              class={ui({
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                textStyle: "caption",
              })}
              style={{ color: safeInk(textMutedVal(), cardBg()) }}
            >
              Muted text specimen
            </span>
          </div>
        </Show>

        <Show when={kind() === "ink" || kind() === "on-ink"}>
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              gap: tokens.spacing[2],
              minWidth: 0,
            })}
            style={{ color: safeInk(current()?.hex, cardBg()) }}
          >
            <span
              class={cx(
                ui({ textStyle: "heading" }),
                role().path === "color.link" ? ui({ textDecorationLine: "underline" }) : null,
              )}
            >
              Aa
            </span>
            <span
              class={cx(
                ui({
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textStyle: "label",
                }),
                role().path === "color.link" ? ui({ textDecorationLine: "underline" }) : null,
              )}
            >
              {name()} on Surface
            </span>
          </div>
        </Show>

        <Show when={kind() === "stroke"}>
          <div
            class={ui({
              width: "full",
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width_2,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              paddingInline: tokens.spacing[3],
              paddingBlock: tokens.spacing[1],
              textStyle: "caption-emphasized",
            })}
            style={{
              "border-color": current()?.hex ?? undefined,
              background: surfaceRaisedVal(),
              color: safeInk(textVal(), surfaceRaisedVal()),
            }}
          >
            Framed with {name()}
          </div>
        </Show>

        <Show
          when={primaryFloor()}
          fallback={
            <Show when={liveRatio()}>
              {(ratio) => (
                <span
                  class={ui({
                    flexShrink: 0,
                    borderRadius: tokens.radius.sm,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: "currentColor",
                    paddingInline: tokens.spacing[2],
                    paddingBlock: tokens.spacing[1],
                    textStyle: "code",
                  })}
                  title={`Text on ${name()} · ${ratio().toFixed(2)}:1`}
                >
                  {ratio().toFixed(1)}:1 ✓
                </span>
              )}
            </Show>
          }
        >
          {(floor) => {
            const holds = () => floor().ratio >= floor().min;
            return (
              <button
                type="button"
                class={cx(
                  button({ tone: "bare" }),
                  ui({
                    position: "relative",
                    zIndex: 10,
                    flexShrink: 0,
                    cursor: "pointer",
                    borderRadius: tokens.radius.sm,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    paddingInline: tokens.spacing[2],
                    paddingBlock: tokens.spacing[1],
                    textStyle: "code",
                  }),
                  holds()
                    ? ui({ borderColor: "currentColor" })
                    : ui({
                        borderColor: tokens.color.semantic.error,
                        backgroundColor: tokens.color.semantic.error,
                        color: tokens.color.on_semantic_error,
                      }),
                )}
                title={`${humanName(floor().fg)} on ${humanName(floor().bg)} · ${floor().ratio.toFixed(2)}:1 (floor ${floor().min}:1)`}
                aria-label={
                  holds()
                    ? `${humanName(floor().fg)} on ${humanName(floor().bg)} · ${floor().ratio.toFixed(1)}:1 of ${floor().min}:1`
                    : `${humanName(floor().fg)} on ${humanName(floor().bg)} · ${floor().ratio.toFixed(1)}:1 of ${floor().min}:1. Show the fix.`
                }
                onClick={(e) => {
                  e.stopPropagation();
                  if (!holds()) setFixing(!fixing());
                  else props.onPick(role().path);
                }}
              >
                {holds()
                  ? `${floor().ratio.toFixed(1)}:1 ✓`
                  : `${floor().ratio.toFixed(1)}:1 < ${floor().min} · Fix`}
              </button>
            );
          }}
        </Show>
      </div>

      {/* In-card FloorFix when failing contrast badge is clicked */}
      <Show
        when={
          fixing() && primaryFloor() && primaryFloor()!.ratio < primaryFloor()!.min
            ? primaryFloor()
            : undefined
        }
      >
        {(failed) => (
          <div class={ui({ position: "relative", zIndex: 10 })}>
            <FloorFix
              floor={failed()}
              role={role()}
              mode={props.mode}
              onClose={() => setFixing(false)}
            />
          </div>
        )}
      </Show>

      {/* Bottom row: Paired Ink selector + Other-mode switch */}
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
          borderTopWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: mix("currentColor", "transparent", 20),
          paddingTop: tokens.spacing[2],
          textStyle: "caption",
        })}
      >
        <Show
          when={inkRole()}
          fallback={
            <span
              class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}
            >
              <Show
                when={primaryFloor()}
                fallback={
                  <span>{kind() === "surface" ? `Carries Text & Border` : `On Surface`}</span>
                }
              >
                {(floor) => (
                  <span>
                    Floor {floor().min}:1 on {humanName(floor().bg)}
                  </span>
                )}
              </Show>
            </span>
          }
        >
          {(ink) => (
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  position: "relative",
                  zIndex: 10,
                  display: "inline-flex",
                  cursor: "pointer",
                  alignItems: "center",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.sm,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  paddingInline: tokens.spacing[2],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "caption-emphasized",
                }),
                selectedInk()
                  ? ui({ borderColor: "currentColor" })
                  : ui({
                      borderColor: "transparent",
                      states: { hover: { borderColor: "currentColor" } },
                    }),
              )}
              title={`Edit ${humanName(ink().path)} (${inkCurrent()?.hex ?? ""})`}
              aria-label={`Edit ${humanName(ink().path)}`}
              aria-current={selectedInk() ? "true" : undefined}
              onClick={(e) => {
                e.stopPropagation();
                props.onPick(ink().path);
              }}
            >
              <swatch
                class={swatch({ size: "sm" })}
                style={{ "--swatch": inkCurrent()?.hex ?? "" }}
                aria-hidden="true"
              />
              <span
                class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}
              >
                Ink: {humanName(ink().path)}
              </span>
            </button>
          )}
        </Show>

        <Show when={otherValue()}>
          {(hex) => (
            <button
              type="button"
              class={cx(
                button({ tone: "bare" }),
                ui({
                  position: "relative",
                  zIndex: 10,
                  display: "inline-flex",
                  flexShrink: 0,
                  cursor: "pointer",
                  alignItems: "center",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.sm,
                  paddingInline: tokens.spacing[1],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "caption",
                }),
              )}
              title={`Switch to ${other() ?? ""} mode (${hex()})`}
              aria-label={`Show ${name()} in ${other() ?? ""} mode`}
              onClick={(e) => {
                e.stopPropagation();
                if (other() !== null) setActiveMode(other()!);
              }}
            >
              <span class={ui({ textTransform: "uppercase" })}>{other()}</span>
              <swatch
                class={swatch({ size: "sm" })}
                style={{ "--swatch": hex() }}
                aria-hidden="true"
              />
            </button>
          )}
        </Show>
      </div>
    </div>
  );
}

function PairChip(props: {
  floor: MeasuredFloor;
  mode: string;
  open: boolean;
  onToggle: () => void;
}) {
  const [numbers, setNumbers] = createSignal(false);
  const holds = () => props.floor.ratio >= props.floor.min;
  const bg = createMemo(
    () => opaqueHex(toHex(tokenValue(activeTree(), props.mode, props.floor.bg))) ?? "#ffffff",
  );
  const ink = createMemo(
    () => opaqueHex(toHex(tokenValue(activeTree(), props.mode, props.floor.fg))) ?? "#111111",
  );
  const ratio = () => `${props.floor.ratio.toFixed(1)} of ${props.floor.min}`;
  const label = () =>
    `${humanName(props.floor.fg)} on ${humanName(props.floor.bg)} · ${props.floor.ratio.toFixed(2)}:1 of ${props.floor.min}:1`;
  return (
    <button
      type="button"
      class={cx(
        button({ tone: "bare" }),
        ui({
          position: "relative",
          zIndex: 10,
          flexShrink: 0,
          cursor: "pointer",
          borderRadius: tokens.radius.sm,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          padding: 0,
        }),
        !holds()
          ? ui({ borderColor: tokens.color.semantic.error, borderWidth: tokens.border.width_2 })
          : null,
      )}
      style={{ background: bg() }}
      title={label()}
      aria-label={holds() ? label() : `${label()}. Show the fix.`}
      aria-expanded={props.open}
      onClick={(e) => {
        e.stopPropagation();
        setNumbers(!numbers());
        if (!holds()) props.onToggle();
      }}
    >
      <span
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          paddingInline: tokens.spacing[2],
          paddingBlock: tokens.spacing[1],
          textStyle: "caption-emphasized",
        })}
        style={{ color: safeInk(ink(), bg()) }}
      >
        <swatch class={swatch({ size: "sm" })} style={{ "--swatch": ink() }} aria-hidden="true" />
        <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}>
          {humanName(props.floor.fg)} on {humanName(props.floor.bg)}
        </span>
        <Show when={numbers()} fallback={<span>{props.floor.ratio.toFixed(1)}:1</span>}>
          <span>{ratio()}</span>
        </Show>
      </span>
    </button>
  );
}

function FloorFix(props: { floor: MeasuredFloor; role: Role; mode: string; onClose: () => void }) {
  const slot = (): "light" | "dark" => (props.mode === "dark" ? "dark" : "light");
  return (
    <div
      class={ui({
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[2],
        borderRadius: tokens.radius.md,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
        padding: tokens.spacing[3],
      })}
    >
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
          textStyle: "caption",
        })}
      >
        <span>
          {humanName(props.floor.fg)} on {humanName(props.floor.bg)} is{" "}
          {props.floor.ratio.toFixed(2)}:1 — needs {props.floor.min}:1.
        </span>
        <button
          type="button"
          class={cx(
            button({ tone: "bare" }),
            ui({
              position: "relative",
              zIndex: 10,
              flexShrink: 0,
              cursor: "pointer",
              padding: 0,
              opacity: 0.8,
              states: { hover: { opacity: 1 } },
            }),
          )}
          aria-label="Close"
          onClick={(e) => {
            e.stopPropagation();
            props.onClose();
          }}
        >
          <span
            class={cx(
              icon("close", { size: "sm" }),
              ui({ display: "inline-block", verticalAlign: em(-0.125), fontSize: tokens.icon.sm }),
            )}
            aria-hidden="true"
          />
        </button>
      </div>
      <Show
        when={props.floor.remedy !== null}
        fallback={
          <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
            No automatic fix — adjust the background fill first.
          </span>
        }
      >
        <button
          type="button"
          class={cx(
            button({ tone: "bare" }),
            ui({
              position: "relative",
              zIndex: 10,
              flexShrink: 0,
              cursor: "pointer",
              justifyContent: "start",
              padding: 0,
              textAlign: "left",
              textStyle: "caption-emphasized",
            }),
          )}
          title={`Set ${props.floor.fg} to ${props.floor.remedy}`}
          onClick={(e) => {
            e.stopPropagation();
            editToken(
              props.floor.fg.split("."),
              props.floor.remedy as string,
              commitSlot(props.role, slot()),
            );
          }}
        >
          <span class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <swatch
              class={swatch({ size: "sm" })}
              style={{ "--swatch": props.floor.remedy ?? "" }}
              aria-hidden="true"
            />
            <span class={ui({ textDecorationLine: "underline" })}>
              Use {humanName(props.floor.fg)} {props.floor.remedy}
            </span>
          </span>
        </button>
      </Show>
    </div>
  );
}

function Ramp() {
  const mode = createMemo(() => activeMode());
  const steps = createMemo(() => neutralRamp(activeTree()));
  const consumers = createMemo(() => stepConsumers(activeTree(), mode()));
  const [custom, setCustom] = createSignal<string | null>(null);
  const valueInMode = (step: { light: string | null; dark: string | null }): string | null =>
    mode() === "dark" ? (step.dark ?? step.light) : step.light;
  const base = () =>
    custom() ??
    valueInMode(steps().find((step) => step.step === "500") ?? { light: null, dark: null }) ??
    "#808080";
  const scale = createMemo<string[]>(() => {
    try {
      return generateScale(base(), steps().length);
    } catch {
      return [];
    }
  });
  const usedBy = (path: string): string => {
    const names = consumers().get(path) ?? [];
    return names.length > 0 ? `Used by ${names.join(", ")}` : "Unused step";
  };
  return (
    <details class={ui({ padding: tokens.spacing[4] })} id="color-ramp">
      <summary class={ui({ cursor: "pointer", textStyle: "label" })}>
        Neutral scale &amp; raw ramp
        <span
          class={ui({
            marginInlineStart: tokens.spacing[2],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          {steps().length} steps · Surface, Border, and Text read these greys
        </span>
      </summary>
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[4],
          paddingTop: tokens.spacing[4],
        })}
      >
        <div
          class={ui({
            display: "grid",
            gridTemplateColumns: { base: 3, sm: 6 },
            gap: tokens.spacing[2],
          })}
        >
          <For each={steps()}>
            {(step) => {
              const rolesUsing = () => consumers().get(step.path) ?? [];
              return (
                <div
                  class={ui({
                    display: "flex",
                    flexDirection: "column",
                    gap: tokens.spacing[1],
                    borderRadius: tokens.radius.sm,
                    borderWidth: tokens.border.width,
                    borderStyle: "solid",
                    borderColor: tokens.color.border,
                    backgroundColor: tokens.color.surface,
                    padding: tokens.spacing[1],
                  })}
                  title={`${step.step} · ${valueInMode(step) ?? ""} — ${usedBy(step.path)}`}
                >
                  <div
                    class={cx(
                      ui({
                        height: tokens.spacing[8],
                        width: "full",
                        borderRadius: tokens.radius.sm,
                        borderWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                      }),
                      rolesUsing().length === 0 ? ui({ opacity: 0.6 }) : null,
                    )}
                    style={{ background: valueInMode(step) ?? "" }}
                  />
                  <div
                    class={ui({
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[4],
                      paddingInline: tokens.spacing[1],
                    })}
                  >
                    <span class={ui({ textStyle: "code" })}>{step.step}</span>
                    <span
                      class={ui({
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        textStyle: "caption",
                        color: tokens.color.text_muted,
                      })}
                    >
                      {rolesUsing()[0] ?? "—"}
                    </span>
                  </div>
                </div>
              );
            }}
          </For>
        </div>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[2],
            flexWrap: "wrap",
            borderTopWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            paddingTop: tokens.spacing[2],
          })}
        >
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              Rebuild from seed
            </span>
            <ColorField
              bare
              value={base()}
              onCommit={(v) => {
                setCustom(v);
                return true;
              }}
            />
          </div>
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            title={`Repaints ${steps()
              .map((s) => s.step)
              .join(", ")} from ${base()}`}
            onClick={() => {
              const names = steps().map((step) => step.step);
              scale().forEach((hex, index) => {
                const name = names[index];
                if (name !== undefined) {
                  editToken(["color", "neutral", name], hex);
                }
              });
              setCustom(null);
            }}
          >
            Rebuild ramp
          </button>
        </div>
      </div>
    </details>
  );
}

function InUse() {
  return (
    <Section id="color-in-use" title="Palette in use">
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[3],
          flexWrap: "wrap",
          borderRadius: tokens.radius.md,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          padding: tokens.spacing[4],
        })}
      >
        <button type="button" class={button({})}>Primary</button>
        <button type="button" class={button({ tone: "danger" })}>
          Danger
        </button>
        <badge class={badge({ tone: "success" })}>Success</badge>
        <badge class={badge({ tone: "warning" })}>Warning</badge>
        <a href="#link" class={ui({ color: tokens.color.link, textDecorationLine: "underline", textDecorationThickness: tokens.link.underline, textUnderlineOffset: tokens.link.offset })}>Link</a>
      </div>
    </Section>
  );
}
