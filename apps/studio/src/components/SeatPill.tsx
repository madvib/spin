/**
 * The seat pill: what the studio is showing, as one joined object.
 *
 * Mode toggle, theme select, and the seat badge — the `join` primitive
 * merges them, so the seams collapse to one border. The pickers keep their
 * machines and binds; only their triggers live inside the pill. The badge
 * names the seat, and its hover card carries the facts the bar used to
 * narrate: counts, file state, scope, and design language.
 */
import { icon } from "spin/icons";
import { createEffect, Show } from "solid-js";
import {
  activeBrand,
  activeModes,
  activeName,
  activeTokenCount,
  divergedFromDisk,
  hasProjectFile,
  isDirty,
  modeChoice,
  registry,
  setActiveMode,
  setActiveName,
  systemMode,
} from "../lib/store.ts";
import { stateLabel } from "../lib/theme.ts";
import { paintThemeSwatches, themeOffered } from "./Settings.tsx";
import Checks from "./Checks.tsx";
/** The studio's words for what is true about the file. */
import { cx, em, inset, pct, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
function fileStateText(dirty: boolean, diverged: boolean): string {
  const parts: string[] = [];
  if (dirty) parts.push(stateLabel("unsaved"));
  if (diverged) parts.push(stateLabel("changed"));
  if (parts.length === 0) parts.push(stateLabel("saved"));
  return parts.join(" · ");
}

export default function SeatPill() {
  const theme = () => activeName();
  const dirty = () => isDirty(theme());
  const diverged = () => divergedFromDisk(theme());
  createEffect(() => paintThemeSwatches());
  /** Where the theme is served from, when it is not the project's own file. */
  const scopeLine = (): string | undefined => {
    if (hasProjectFile(theme())) return undefined;
    const origin = registry()?.find((entry) => entry.name === theme())?.origin;
    if (origin === "brand") return "Read-only — served from the brand";
    if (origin === "verbatim") return "Read-only — served from verbatim themes";
    return undefined;
  };
  const badgeText = () => {
    const brand = activeBrand();
    // A theme backed by its own brand names it once: `probe · probe` says
    // nothing twice does not. The pair shows only when they differ.
    return brand === undefined || brand.name === theme() ? theme() : `${brand.name} · ${theme()}`;
  };
  const language = (): string | undefined => activeBrand()?.designLanguage;
  const counts = () => activeTokenCount();
  return (
    <div
      class={ui({
        display: "inline-flex",
        minWidth: 0,
        alignItems: "center",
        borderRadius: tokens.radius.full,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface,
      })}
    >
      <studio-mode-pill
        class={ui({ display: "inline-flex", alignItems: "center" })}
        prop:value={modeChoice()}
        prop:modes={[...activeModes()]}
        prop:hideWhenSingle={activeModes().length <= 1}
        prop:systemMode={systemMode()}
        prop:syncDocument={false}
        on:value-change={(event: CustomEvent<{ value: string }>) => {
          const next = event.detail.value;
          setActiveMode(next === "dark" || next === "system" ? next : "light");
        }}
      />
      <span
        class={ui({
          height: tokens.spacing[5],
          borderInlineStartWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
        })}
        aria-hidden="true"
      />
      <studio-theme-picker
        class={ui({ display: "inline-flex", alignItems: "center" })}
        prop:value={activeName()}
        prop:themes={themeOffered()}
        prop:syncDocument={false}
        on:value-change={(event: CustomEvent<{ value: string }>) => {
          setActiveName(event.detail.value);
        }}
      />
      <span
        class={ui({
          display: { base: "none", sm: "inline-block" },
          height: tokens.spacing[5],
          borderInlineStartWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
        })}
        aria-hidden="true"
      />
      <studio-seat-card
        class={ui({ display: { base: "none", sm: "inline-flex" }, alignItems: "center" })}
      >
        <span
          slot="badge"
          data-testid="seat-badge"
          aria-label={dirty() ? `${badgeText()} · unsaved changes` : badgeText()}
          title={scopeLine()}
          class={ui({
            display: "inline-flex",
            alignItems: "center",
            gap: tokens.spacing[1],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
        >
          <span
            class={ui({
              position: "absolute",
              width: 1,
              height: 1,
              overflow: "hidden",
              whiteSpace: "nowrap",
              clipPath: inset(pct(50)),
            })}
          >
            {badgeText()}
          </span>
          <Show when={dirty()}>
            <span
              class={ui({
                display: "inline-block",
                height: tokens.spacing[2],
                width: tokens.spacing[2],
                borderRadius: tokens.radius.full,
                backgroundColor: tokens.color.primary,
                color: tokens.color.on_primary,
              })}
              aria-hidden="true"
            />
          </Show>
          <Show
            when={scopeLine()}
            fallback={
              <span
                class={cx(
                  icon("info", { size: "sm" }),
                  ui({
                    display: "inline-block",
                    verticalAlign: em(-0.125),
                    fontSize: tokens.icon.sm,
                  }),
                )}
                aria-hidden="true"
              />
            }
          >
            <span
              class={cx(
                icon("lock", { size: "sm" }),
                ui({
                  display: "inline-block",
                  verticalAlign: em(-0.125),
                  fontSize: tokens.icon.sm,
                }),
              )}
              aria-hidden="true"
            />
          </Show>
        </span>
        <div
          slot="card"
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[1],
            textStyle: "body",
          })}
        >
          <p class={ui({ textStyle: "body" })}>
            Theme: {theme()}
            <Show when={activeBrand()} keyed>
              {(brand) => (
                <span class={ui({ color: tokens.color.text_muted })}> · Brand: {brand.name}</span>
              )}
            </Show>
          </p>
          <p class={ui({ textStyle: "body" })}>
            {counts().authored} authored · {counts().composed} composed
          </p>
          <p class={ui({ color: tokens.color.text_muted })}>{fileStateText(dirty(), diverged())}</p>
          <Show when={scopeLine()} keyed>
            {(line) => <p class={ui({ color: tokens.color.text_muted })}>{line}</p>}
          </Show>
          <Show when={language()} keyed>
            {(name) => <p class={ui({ color: tokens.color.text_muted })}>{name}</p>}
          </Show>
        </div>
      </studio-seat-card>
      <span
        class={ui({
          height: tokens.spacing[5],
          borderInlineStartWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
        })}
        aria-hidden="true"
      />
      <Checks />
    </div>
  );
}
