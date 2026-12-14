import { createMemo, Show } from "solid-js";
import type { JSX } from "solid-js";
import { tokenStatus } from "../lib/live-edit.ts";
import {
  activeBrand,
  activeMode,
  activeName,
  refusalFor,
  registry,
  themeText,
} from "../lib/store.ts";
import { layersOf, leafOrigin, originFile, originLabel } from "../lib/origin.ts";

import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge } from "spin/primitives";
const hintChip = ui({
  visibility: "hidden",
  position: "absolute",
  zIndex: tokens.z_index.dropdown,
  textStyle: "caption",
  backgroundColor: tokens.color.surface_raised,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.sm,
  paddingBlock: tokens.spacing[1],
  paddingInline: tokens.spacing[2],
  overflow: "hidden",
  color: tokens.color.text,
  width: "max-content",
  maxWidth: rem(16),
  insetInlineStart: 0,
  top: "full",
  states: {
    groupHover: { visibility: "visible" },
    groupFocus: { visibility: "visible" },
    popoverOpen: { visibility: "visible" },
  },
});
export { Marker, Section } from "@spinjs/kit";

/** Scroll rail, centred column, project surface. */
export function ConcernPage(props: {
  title: string;
  /** One line, in plain words: what the page is for. */
  note?: string;
  /** Optional header action beside the page title. */
  action?: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div
      data-studio-chrome=""
      class={ui({
        minHeight: 0,
        minWidth: 0,
        flex: 1,
        overflowY: "auto",
        backgroundColor: tokens.color.surface,
        padding: { base: tokens.spacing[4], sm: tokens.spacing[6] },
      })}
    >
      <div
        class={ui({
          marginInline: "auto",
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[8],
          maxWidth: tokens.breakpoint.lg,
        })}
      >
        <header class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <div
            class={ui({
              display: "flex",
              alignItems: "center",
              justifyContent: "between",
              gap: tokens.spacing[4],
            })}
          >
            <h1 class={ui({ textStyle: "display" })}>{props.title}</h1>
            {props.action}
          </div>
          {props.note ? (
            <p class={ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted })}>
              {props.note}
            </p>
          ) : null}
        </header>
        {props.children}
      </div>
    </div>
  );
}

/** Raised card framing a figure; padding skipped when the caller supplies its own. */
export function Frame(props: { children: JSX.Element; class?: string }) {
  const hasPad = () => /\bp[xytrbl]?-\d|\bp-\[|\bu-padding/.test(props.class ?? "");
  return (
    <div
      data-studio-specimen=""
      class={cx(hasPad() ? undefined : ui({ padding: tokens.spacing[4] }), props.class)}
    >
      <div class={ui({ display: "contents" })}>{props.children}</div>
    </div>
  );
}

function StatusChip(props: {
  tone: "muted" | "accent" | "primary";
  textStyle: "code" | "caption";
  label: () => JSX.Element;
  hint: () => JSX.Element;
  title?: () => string | undefined;
}) {
  return (
    <span class={ui({ display: "inline-flex", alignItems: "center" })}>
      <span
        tabindex="0"
        title={props.title?.()}
        class={ui({
          borderRadius: tokens.radius.sm,
          backgroundColor: tokens.color.surface_sunken,
          paddingInline: tokens.spacing[1],
          paddingBlock: tokens.spacing[1],
          textStyle: props.textStyle === "caption" ? "caption" : "code",
          color:
            props.tone === "accent"
              ? tokens.color.accent
              : props.tone === "primary"
                ? tokens.color.primary
                : tokens.color.text_muted,
        })}
      >
        {props.label()}
      </span>
      <span class={cx(hintChip, ui({ translate: "none" }))}>{props.hint()}</span>
    </span>
  );
}

/** One token-table row: fixed-width path/utility columns, editor wraps instead of widening the page. */
export function TokenLine(props: {
  path: string;
  /** The utility an author writes, when the family spends one. */
  utility?: string;
  /** Optional inline specimen or bar rendered between the label and the control. */
  specimen?: JSX.Element;
  editor: JSX.Element;
}) {
  const projectText = () => registry()?.find((theme) => theme.name === activeName())?.text;
  const status = createMemo(() =>
    tokenStatus(themeText(), projectText(), props.path, activeMode()),
  );
  const layers = createMemo(() => {
    const brand = activeBrand();
    if (brand === undefined) return undefined;
    return layersOf(brand.layers, brand.designLanguage);
  });
  return (
    <li
      data-studio-chrome=""
      class={ui({
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: tokens.spacing[4],
        rowGap: tokens.spacing[2],
        borderBottomWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        paddingBlock: tokens.spacing[3],
        states: {
          last: { borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border },
        },
      })}
    >
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          gap: tokens.spacing[2],
          minWidth: 0,
          maxWidth: "full",
          flexWrap: "wrap",
        })}
      >
        <code class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}>
          {props.path}
        </code>
        <Show when={status().aliasOf}>
          {(target) => (
            <StatusChip
              tone="muted"
              textStyle="code"
              label={() => <>→ {target()}</>}
              hint={() => <>Points at {target()}</>}
            />
          )}
        </Show>
        <Show when={activeMode() === "dark" && status().restatedInDark}>
          <StatusChip
            tone="accent"
            textStyle="code"
            label={() => "dark"}
            hint={() => "Overridden in dark mode"}
          />
        </Show>
        <Show when={status().modified}>
          <StatusChip
            tone="primary"
            textStyle="code"
            label={() => "edited"}
            hint={() => "Modified in this session"}
          />
        </Show>
        <Show when={layers()}>
          {(held) => {
            const origin = () => leafOrigin(props.path.split("."), held());
            return (
              <StatusChip
                tone="muted"
                textStyle="caption"
                label={() => originLabel(origin())}
                hint={() => originFile(origin(), props.path.split("."), held())}
                title={() => originFile(origin(), props.path.split("."), held())}
              />
            );
          }}
        </Show>
      </div>
      <Show when={props.utility}>
        <code
          class={ui({
            width: rem(7),
            flexShrink: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          })}
        >
          {props.utility}
        </code>
      </Show>
      <Show when={props.specimen}>
        <div data-studio-specimen="" class={ui({ minWidth: rem(8), flex: 1 })}>
          {props.specimen}
        </div>
      </Show>
      <div
        class={ui({
          marginInlineStart: "auto",
          width: { base: "full", sm: "auto" },
          minWidth: 0,
          maxWidth: { sm: "full" },
        })}
      >
        {props.editor}
      </div>

      <Show when={refusalFor(props.path)}>
        {(message) => (
          <p class={ui({ width: "full", color: tokens.color.semantic.error })} role="alert">
            {message()}
          </p>
        )}
      </Show>
    </li>
  );
}

/** Status pill, via the badge primitive. */
const TONE_CLASSES = {
  primary: "primary",
  accent: "accent",
  warning: "warning",
  error: "danger",
  info: "info",
} as const;

export function Badge(props: { tone: keyof typeof TONE_CLASSES; children: JSX.Element }) {
  return (
    <badge class={cx(badge({ tone: TONE_CLASSES[props.tone] }), ui({ flexShrink: 0 }))}>
      {props.children}
    </badge>
  );
}

/** Token chip: path beside value; spans (not `code`) to avoid a nested inline-code fill. */
export function TokenChip(props: { path: string; value: string }) {
  return (
    <span
      class={ui({
        display: "inline-flex",
        maxWidth: "full",
        alignItems: "baseline",
        gap: tokens.spacing[2],
        borderRadius: tokens.radius.sm,
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        backgroundColor: tokens.color.surface_raised,
        paddingInline: tokens.spacing[1],
        paddingBlock: tokens.spacing[1],
      })}
    >
      <span
        class={ui({
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          textStyle: "code",
          color: tokens.color.text_muted,
        })}
      >
        {props.path}
      </span>
      <span class={ui({ flexShrink: 0, textStyle: "code" })}>{props.value}</span>
    </span>
  );
}
