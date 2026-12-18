import spin from "@spinjs/dev/design-system";

export default spin({
  brand: "*",
  // The embed shell wears string classes for the published toolchain the
  // playground embeds; they are another compiler's input, not this one's.
  include: [
    "!src/playground/embed-shell.ts",
    // Quickstart snippets are code samples for the playground toolchain,
    // not this compiler's input either.
    "!src/pages/docs/getting-started/getting-started.snippets.ts",
  ],
});
