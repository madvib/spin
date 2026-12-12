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

/**
 * The section furniture is the product's, not the studio's: `@spinjs/kit`
 * exports the marked heading, the note and the fact on the right, and the
 * docs and the reference app read the same component. The pages here import
 * them from this module so a concern page reads as one vocabulary.
 */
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

/**
 * The furniture every concern page is built from.
 *
 * The overview is the model. It opens with a name and one line saying what
 * the page is for; it marks a section with a bar in the acting colour and
 * carries the fact the section holds on the right; it shows a token as its
 * path beside its value; and it frames a figure in a card, so a figure reads
 * as a figure and not as part of the page around it.
 *
 * These pieces are written down here so the pages that EDIT a concern are
 * made of the same vocabulary as the page that SHOWS it — and so the
 * vocabulary lives in one place instead of in five copies of the same three
 * class strings.
 *
 * The colour means something, and the meanings are the theme's own:
 *
 * - `primary` is the acting colour: the specimen under edit, a scale's
 *   bars, the control that is on.
 * - `accent` is the thing in play: the step a reader has chosen, the curve
 *   being dragged, the family that is not the page's subject.
 * - the semantic colours are statuses, and only statuses: a role the theme
 *   owes and has not declared is an error, a token a component wants and
 *   the theme has never spelled is a warning.
 * - `on-*` is the ink ON a fill, and it is only ever used on a fill: the
 *   theme says what reads on its own colours, and the page asks.
 */

/**
 * The frame a concern page sits in.
 *
 * The overview's frame: the page's own scroll rail, a column that is
 * centred and padded, and a measure wide enough for a table of tokens to
 * sit in. The pane's paper is the project's, because its ink is — the
 * default ink needs no naming, so a header that only agrees with the
 * chrome's surface by luck is a bug in the page, not the chrome.
 */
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

/**
 * The frame a figure stands in.
 *
 * A raised card, the way the overview frames a concern: the figure is not
 * part of the page around it, and the card is what says so. The surface, the
 * corner, the edge and the air are the card primitive's decisions, so the
 * studio does not restate them.
 */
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

/**
 * One line of a token table.
 *
 * The columns are the same on every table the concern pages draw: the
 * token's path, the utility an author writes, and the editor that changes
 * it. The first two are FIXED widths, so the columns line up down the table
 * and the eye reads a column rather than a row — and the editor follows the
 * name instead of being pushed to the far edge of a wide page, which is what
 * a stretched row is: a name at one end and a control at the other with
 * nothing in between. The editor may SHRINK, so a row whose control is
 * wider than the page wraps inside itself rather than pushing the page
 * sideways — a page that scrolls sideways in a drawer is a page the reader
 * cannot widen.
 */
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
            <span class={ui({ display: "inline-flex", alignItems: "center" })}>
              <span
                tabindex="0"
                class={ui({
                  borderRadius: tokens.radius.sm,
                  backgroundColor: tokens.color.surface_sunken,
                  paddingInline: tokens.spacing[1],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "code",
                  color: tokens.color.text_muted,
                })}
              >
                → {target()}
              </span>
              <span class={cx(hintChip, ui({ insetInlineStart: 0, translate: "none" }))}>
                Points at {target()}
              </span>
            </span>
          )}
        </Show>
        <Show when={activeMode() === "dark" && status().restatedInDark}>
          <span class={ui({ display: "inline-flex", alignItems: "center" })}>
            <span
              tabindex="0"
              class={ui({
                borderRadius: tokens.radius.sm,
                backgroundColor: tokens.color.surface_sunken,
                paddingInline: tokens.spacing[1],
                paddingBlock: tokens.spacing[1],
                textStyle: "code",
                color: tokens.color.accent,
              })}
            >
              dark
            </span>
            <span class={cx(hintChip, ui({ insetInlineStart: 0, translate: "none" }))}>
              Overridden in dark mode
            </span>
          </span>
        </Show>
        <Show when={status().modified}>
          <span class={ui({ display: "inline-flex", alignItems: "center" })}>
            <span
              tabindex="0"
              class={ui({
                borderRadius: tokens.radius.sm,
                backgroundColor: tokens.color.surface_sunken,
                paddingInline: tokens.spacing[1],
                paddingBlock: tokens.spacing[1],
                textStyle: "code",
                color: tokens.color.primary,
              })}
            >
              edited
            </span>
            <span class={cx(hintChip, ui({ insetInlineStart: 0, translate: "none" }))}>
              Modified in this session
            </span>
          </span>
        </Show>
        <Show when={layers()}>
          {(held) => {
            const origin = () => leafOrigin(props.path.split("."), held());
            return (
              <span class={ui({ display: "inline-flex", alignItems: "center" })}>
                <span
                  tabindex="0"
                  class={ui({
                    borderRadius: tokens.radius.sm,
                    backgroundColor: tokens.color.surface_sunken,
                    paddingInline: tokens.spacing[1],
                    paddingBlock: tokens.spacing[1],
                    textStyle: "caption",
                    color: tokens.color.text_muted,
                  })}
                  title={originFile(origin(), props.path.split("."), held())}
                >
                  {originLabel(origin())}
                </span>
                <span class={cx(hintChip, ui({ insetInlineStart: 0, translate: "none" }))}>
                  {originFile(origin(), props.path.split("."), held())}
                </span>
              </span>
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
      {/* A refused value is said where the value was asked for. The banner
          at the top of the work says what the studio last refused; a reader
          scrolled to a token halfway down a page is not looking at it, and
          the message they need is the one beside the control they hold. */}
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

/**
 * A status, as a pill.
 *
 * The primitive's own badge, with the studio's tone names mapped onto the
 * variants the theme declares. The fill, the ink on it, the radius and the
 * padding are the badge's decisions — the studio does not restate them, so a
 * theme that changes its palette changes every status in the tool.
 */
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

/**
 * A token, as a chip: its path beside its value.
 *
 * The path is the token's name and the value is what it is worth now; the
 * two are one fact, so they share a line and one chip. The chip is a raised
 * surface with a hairline — the studio's own small chip, the one the count
 * beside a component's name wears — because a token is a fact on the page
 * rather than a control, and the value is the half that gives way when the
 * column is narrow: the path is what identifies the token.
 *
 * The two halves are spans and not `code` elements: the theme draws inline
 * code on a surface of its own, and a chip that carried one would have two
 * fills inside it and read as two things.
 *
 * The chip's own air is the theme's nearest named step. `py-0.5` and
 * `px-1.5` are half steps the scale does not declare, so they generate no
 * CSS at all and the chip would have had no padding whatsoever; the named
 * steps stand in, and the chip is a little more open than the half steps
 * would have made it.
 */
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
