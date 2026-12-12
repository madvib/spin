import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side } from "@spinjs/spinnaret/runtime";

// A document table that fits its container by default: cells wrap rather
// than forcing a scrollport, and only a column the author pins (numeric
// `data-align="end"` cells stay on one line) can push the table wide enough
// to need one. The header row carries no tint — a semibold label over a
// strong rule — and sticks only while a scroll container carries it.
// Selections match by class; tags appear only in nested refinements.
export const table = definePrimitive("table", {
  base: {
    textStyle: "body-sm",
    width: "full",
    color: tokens.color.text,
    borderCollapse: "collapse",
    borderSpacing: 0,
    fontVariantNumeric: "tabular-nums",
    textAlign: "start",
    nest: {
      "td, th": {
        paddingInline: tokens.spacing[3],
        paddingBlock: tokens.spacing[2],
        borderBottom: side(tokens.border.width, "solid", tokens.color.border),
      },
      th: {
        fontFamily: tokens.element.th.type.family,
        fontSize: tokens.element.th.type.size,
        fontWeight: tokens.element.th.type.weight,
        letterSpacing: tokens.element.th.type.tracking,
        lineHeight: tokens.element.th.type.leading,
        color: tokens.color.text_muted,
        backgroundColor: tokens.color.surface,
        borderBottom: side(tokens.border.width, "solid", tokens.color.border_strong),
        position: "sticky",
        zIndex: 1,
        textAlign: "start",
        insetBlockStart: 0,
      },
      'th[scope="row"]': {
        fontFamily: tokens.font.style.body_emphasized.family,
        fontSize: tokens.font.style.body_emphasized.size,
        fontWeight: tokens.font.style.body_emphasized.weight,
        letterSpacing: tokens.font.style.body_emphasized.tracking,
        lineHeight: tokens.font.style.body_emphasized.leading,
        color: tokens.color.text,
        backgroundColor: "transparent",
        borderBottom: side(tokens.border.width, "solid", tokens.color.border),
        position: "static",
        textAlign: "start",
      },
      '[data-align="end"]': { textAlign: "end", whiteSpace: "nowrap" },
      '[data-align="center"]': { textAlign: "center" },
      caption: {
        fontFamily: tokens.element.caption.type.family,
        fontSize: tokens.element.caption.type.size,
        fontWeight: tokens.font.style.caption_emphasized.weight,
        letterSpacing: tokens.element.caption.type.tracking,
        lineHeight: tokens.element.caption.type.leading,
        color: tokens.color.text,
        textAlign: "start",
        paddingBlockEnd: tokens.spacing[2],
      },
      ":is(tbody, tfoot) > tr:last-child > :is(td, th)": { borderBottom: "none" },
      ":is(tbody, thead) > tr:first-child > *": { borderTop: "none" },
      "tfoot > tr > :is(td, th)": {
        fontWeight: tokens.font.style.body_emphasized.weight,
        borderTop: side(tokens.border.width, "solid", tokens.color.border),
        borderBottom: "none",
      },
    },
  },
  variants: {
    striped: {
      true: {
        nest: {
          "table& tbody > tr:nth-of-type(odd) > *": { backgroundColor: tokens.color.surface_sunken },
        },
      },
    },
    wrap: {
      true: {
        tableLayout: "fixed",
        nest: {
          "table& :is(td, th)": {
            whiteSpace: "normal",
            verticalAlign: "top",
            overflowWrap: "anywhere",
          },
        },
      },
    },
    bordered: {
      true: {
        borderWidth: tokens.border.width,
        borderStyle: "solid",
        borderColor: tokens.color.border,
        nest: {
          "td:not(:last-child), th:not(:last-child)": {
            borderInlineEnd: side(tokens.border.width, "solid", tokens.color.border),
          },
        },
      },
    },
    density: {
      compact: {
        nest: {
          "td, th": { paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1] },
        },
      },
      spacious: {
        nest: {
          "td, th": { paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[3] },
        },
      },
    },
  },
});
