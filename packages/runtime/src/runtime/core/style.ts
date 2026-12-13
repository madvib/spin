/** Custom properties pass through untouched (case is their name); written to `style` IDL, never the attribute. */

/** `{ backgroundColor: "red" }` → `"background-color:red;"`. */
export function toStyleString(style: Record<string, unknown>): string {
  let out = "";
  for (const key in style) {
    const value = style[key];
    if (value === null || value === undefined) continue;
    if (!key.startsWith("--")) {
      const dashed = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
      out += `${dashed}:${value};`;
      continue;
    }
    out += `${key}:${value};`;
  }
  return out;
}
