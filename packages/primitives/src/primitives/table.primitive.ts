import { tokens } from "@spinjs/theme/tokens";
import { definePrimitive, side } from "@spinjs/spinnaret/runtime";

// Migrated from the table sheet: wrapping selects plainly with a nested
// cell rule; striping nests its zebra row rule under the selection.
// Selections match by class; tags appear only in nested refinements.
export const table = definePrimitive("table", {
  base: {
    textStyle: "body",
    width: "full",
    color: tokens.color.text,
    minWidth: "max-content",
    borderCollapse: "collapse",
    borderSpacing: 0,
    fontVariantNumeric: "tabular-nums",
    textAlign: "start",
    nest: {
      "td, th": {
        padding: tokens.spacing[2],
        whiteSpace: "nowrap",
        borderBottom: side(tokens.border.width, "solid", tokens.color.border),
      },
      th: {
        fontFamily: tokens.element.th.type.family,
        fontSize: tokens.element.th.type.size,
        fontWeight: tokens.element.th.type.weight,
        letterSpacing: tokens.element.th.type.tracking,
        lineHeight: tokens.element.th.type.leading,
        color: tokens.color.text_muted,
        backgroundColor: tokens.color.surface_raised,
        position: "sticky",
        zIndex: 1,
        textAlign: "start",
        insetBlockStart: 0,
      },
      caption: {
        fontFamily: tokens.element.caption.type.family,
        fontSize: tokens.element.caption.type.size,
        fontWeight: tokens.element.caption.type.weight,
        letterSpacing: tokens.element.caption.type.tracking,
        lineHeight: tokens.element.caption.type.leading,
        color: tokens.color.text_muted,
        textAlign: "start",
        paddingBlockEnd: tokens.spacing[2],
      },
      ":is(tbody, tfoot, thead) > tr:last-child > :is(td, th)": { borderBottom: "none" },
      ":is(tbody, thead) > tr:first-child > *": { borderTop: "none" },
      "tfoot > tr > :is(td, th)": {
        fontWeight: tokens.font.style.body_emphasized.weight,
        borderTop: side(tokens.border.width, "solid", tokens.color.border),
        borderBottom: "none",
      },
      'th[scope="col"][data-align="end"]': { textAlign: "end" },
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
        minWidth: 0,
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
  },
});
