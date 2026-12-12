import { tokens } from "@spinjs/theme/tokens";
import { ch, definePrimitive, div, max, mul, side } from "@spinjs/spinnaret/runtime";

// Block margins provide rhythm independently of the padding inside boxed elements.
export const prose = definePrimitive("prose", {
  base: {
    display: "block",
    maxWidth: ch(65),
    textAlign: "start",
    textStyle: "body",
    color: tokens.color.text,
    overflowWrap: "anywhere",
    nest: {
      "h1": {
        fontFamily: tokens.element.h1.type.family,
              fontSize: tokens.element.h1.type.size,
              fontWeight: tokens.element.h1.type.weight,
              letterSpacing: tokens.element.h1.type.tracking,
              lineHeight: tokens.element.h1.type.leading,
              marginBlockStart: tokens.spacing[6]
      },
      "h2": {
        fontFamily: tokens.element.h2.type.family,
              fontSize: tokens.element.h2.type.size,
              fontWeight: tokens.element.h2.type.weight,
              letterSpacing: tokens.element.h2.type.tracking,
              lineHeight: tokens.element.h2.type.leading,
              marginBlockStart: tokens.spacing[6]
      },
      "h3": {
        fontFamily: tokens.element.h3.type.family,
              fontSize: tokens.element.h3.type.size,
              fontWeight: tokens.element.h3.type.weight,
              letterSpacing: tokens.element.h3.type.tracking,
              lineHeight: tokens.element.h3.type.leading,
              marginBlockStart: tokens.spacing[4]
      },
      "h4": {
        fontFamily: tokens.element.h4.type.family,
              fontSize: tokens.element.h4.type.size,
              fontWeight: tokens.element.h4.type.weight,
              letterSpacing: tokens.element.h4.type.tracking,
              lineHeight: tokens.element.h4.type.leading,
              marginBlockStart: tokens.spacing[4]
      },
      "h5": {
        fontFamily: tokens.element.h5.type.family,
              fontSize: tokens.element.h5.type.size,
              fontWeight: tokens.element.h5.type.weight,
              letterSpacing: tokens.element.h5.type.tracking,
              lineHeight: tokens.element.h5.type.leading,
              marginBlockStart: tokens.spacing[4]
      },
      "h6": {
        fontFamily: tokens.element.h6.type.family,
              fontSize: tokens.element.h6.type.size,
              fontWeight: tokens.element.h6.type.weight,
              letterSpacing: tokens.element.h6.type.tracking,
              lineHeight: tokens.element.h6.type.leading,
              marginBlockStart: tokens.spacing[4]
      },
      "p": {
        fontFamily: tokens.element.p.type.family,
              fontSize: tokens.element.p.type.size,
              fontWeight: tokens.element.p.type.weight,
              letterSpacing: tokens.element.p.type.tracking,
              lineHeight: tokens.element.p.type.leading,
      },
      "ul": {
        textStyle: "body",
              paddingBlockStart: 0,
              listStyleType: "disc",
              paddingInlineStart: mul(tokens.spacing[4], 1.5)
      },
      "ol": {
        textStyle: "body",
              paddingBlockStart: 0,
              listStyleType: "decimal",
              paddingInlineStart: mul(tokens.spacing[4], 1.5)
      },
      "li": {
        textStyle: "body"
      },
      "dt": {
        fontFamily: tokens.element.dt.type.family,
              fontSize: tokens.element.dt.type.size,
              fontWeight: tokens.element.dt.type.weight,
              letterSpacing: tokens.element.dt.type.tracking,
              lineHeight: tokens.element.dt.type.leading
      },
      "dd": {
        paddingBlockStart: tokens.spacing[2], paddingInlineStart: tokens.spacing[4]
      },
      "blockquote": {
        fontFamily: tokens.element.blockquote.type.family,
              fontSize: tokens.element.blockquote.type.size,
              fontWeight: tokens.element.blockquote.type.weight,
              letterSpacing: tokens.element.blockquote.type.tracking,
              lineHeight: tokens.element.blockquote.type.leading,
                color: tokens.color.text_muted,
              paddingBlock: tokens.spacing[2],
              paddingInline: tokens.spacing[4],
              borderInlineStart: side(tokens.border.width, "solid", tokens.color.border)
      },
      "code": {
        fontFamily: tokens.element.code.type.family,
              fontSize: tokens.element.code.type.size,
              fontWeight: tokens.element.code.type.weight,
              letterSpacing: tokens.element.code.type.tracking,
              lineHeight: tokens.element.code.type.leading,
              borderRadius: tokens.radius.sm,
              backgroundColor: tokens.color.surface_raised,
              color: tokens.color.text,
              paddingBlock: div(tokens.spacing[1], 2),
              paddingInline: tokens.spacing[1]
      },
      "samp": {
        textStyle: "code"
      },
      "pre": {
        marginBlock: tokens.spacing[4],
        fontFamily: tokens.font.style.code.family,
                borderRadius: tokens.radius.md,
              backgroundColor: tokens.color.surface_raised,
              paddingBlock: tokens.spacing[2],
              paddingInline: tokens.spacing[4],
              overflowX: "auto",
              color: tokens.color.text,
              lineHeight: 1.5
      },
      "a": {
        color: tokens.color.link,
              textDecorationLine: "underline",
              textDecorationThickness: tokens.link.underline,
              textUnderlineOffset: tokens.link.offset
      },
      "a:hover": {
        // Main's --color-link-hover is never defined by any theme, so the
        // sheet's hover color is invalid and the link color shows through.
        color: tokens.color.link,
        textDecorationThickness: max(div(tokens.icon.md, 10), mul(tokens.link.underline, 2))
      },
      "a:focus-visible": {
        borderRadius: tokens.radius.sm,
              outline: side(tokens.focus.width, "solid", tokens.color.focus_ring),
              outlineOffset: tokens.focus.offset
      },
      "strong, b": {
        fontWeight: tokens.font.style.body_emphasized.weight
      },
      "small": {
        fontFamily: tokens.element.small.type.family,
              fontSize: tokens.element.small.type.size,
              fontWeight: tokens.element.small.type.weight,
              letterSpacing: tokens.element.small.type.tracking,
              lineHeight: tokens.element.small.type.leading,
              color: tokens.color.text_muted
      },
      "sub, sup": {
        textStyle: "caption"
      },
      "figure": {
                paddingInline: 0
      },
      "figcaption": {
        fontFamily: tokens.element.figcaption.type.family,
              fontSize: tokens.element.figcaption.type.size,
              fontWeight: tokens.element.figcaption.type.weight,
              letterSpacing: tokens.element.figcaption.type.tracking,
              lineHeight: tokens.element.figcaption.type.leading,
              color: tokens.color.text_muted,
              paddingBlockStart: tokens.spacing[1],
                textAlign: "start"
      },
      "> :first-child": {
        marginBlockStart: 0
      },
      "> :last-child": {
        marginBlockEnd: 0
      },
      "> * + *": {
        marginBlockStart: tokens.spacing[4]
      },
      "hr": {
        marginBlockStart: tokens.spacing[4], marginBlockEnd: tokens.spacing[4]
      },
      "p + p": {
        marginBlockStart: tokens.spacing[4]
      },
      "li + li": {
        paddingBlockStart: tokens.spacing[2]
      },
      "blockquote footer": {
        textStyle: "caption", paddingBlockStart: tokens.spacing[1]
      },
      "pre code": {
        padding: tokens.spacing[0], backgroundColor: "transparent"
      },
      "abbr[title]": {
        cursor: "help", textDecoration: "underline dotted"
      },
      "mark": {
        backgroundColor: tokens.color.accent,
              color: tokens.color.on_accent,
              paddingBlock: 0,
              paddingInline: div(tokens.spacing[1], 2)
      },
      "ins": {
        textDecoration: "underline",
              textDecorationColor: tokens.color.semantic.success,
              color: tokens.color.text
      },
      "del": {
        textDecoration: "line-through",
              textDecorationColor: tokens.color.semantic.error,
              color: tokens.color.text
      },
      "img, video": {
        display: "block", maxWidth: "full", height: "auto", borderRadius: tokens.radius.md
      },
      "canvas, svg": {
        display: "block", maxWidth: "full", height: "auto"
      },
      "iframe, embed, object": {
        display: "block",
              maxWidth: "full",
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              borderRadius: tokens.radius.md
      }
    },
  },
});
