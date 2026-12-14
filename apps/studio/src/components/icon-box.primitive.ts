import { definePrimitive } from "@spinjs/spinnaret/runtime";

// Icon markup is foreign HTML: size the glyph svg by descendant rule.
export const iconBox = definePrimitive("icon-box", {
  base: {
    display: "block",
    nest: {
      "> svg": { display: "block", width: "full", height: "full" },
    },
  },
});
