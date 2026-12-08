import { definePrimitive } from "@spinjs/spinnaret/runtime";

// Foreign-svg box: icon markup arrives as HTML the compiler never sees, so
// the glyph fills by descendant rule rather than by props on the svg itself.
export const iconBox = definePrimitive("icon-box", {
  base: {
    display: "block",
    nest: {
      "> svg": { display: "block", width: "full", height: "full" },
    },
  },
});
