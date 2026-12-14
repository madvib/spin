/**
 * The style a removed raw type utility means: the element's default style,
 * else the style whose tuple carries the removed value, else the first
 * style in reading order.
 */

/** The five tuple fields of a declared style. */
const STYLE_FIELDS = ["family", "size", "weight", "tracking", "leading"] as const;

/** The part of `cls` after `prefix`, or "" when it does not start with it. */
function suffixAfter(cls: string, prefix: string): string {
  return cls.startsWith(prefix) ? cls.slice(prefix.length) : "";
}

/** The declared style whose tuple matches the element's emitted `--element-<tag>-type-*` tuple. */
function elementStyleIn(
  values: ReadonlyMap<string, string>,
  styles: readonly { name: string; values: ReadonlyMap<string, string> }[],
  tag: string,
): string | undefined {
  const element = STYLE_FIELDS.map((field) =>
    values.get(`--element-${tag}-type-${field}`)
  );
  if (element.some((value) => value === undefined)) return undefined;
  const found = styles.find((style) =>
    STYLE_FIELDS.every((field, i) => style.values.get(field) === element[i])
  );
  return found?.name;
}

/** One declared style, with the tuple values the theme resolved for it. */
export interface StyleTuple {
  /** The style's name, as `type-<name>` spends it. */
  readonly name: string;
  /** The resolved family/size/weight values, by tuple field. */
  readonly values: ReadonlyMap<string, string>;
}

/**
 * Whether a class is a removed raw type utility. A `text-*` colour names
 * the palette, not the scale, and stays silent.
 */
export function isRemovedTypeUtility(cls: string): boolean {
  if (cls.startsWith("text-")) {
    const rest = suffixAfter(cls, "text-");
    return rest.length > 0 && !rest.includes("/") && !rest.includes("[");
  }
  return (
    suffixAfter(cls, "leading-").length > 0 ||
    suffixAfter(cls, "tracking-").length > 0 ||
    suffixAfter(cls, "font-").length > 0
  );
}

/** The dimension/step a removed utility names; undefined when the theme declares the step nowhere. */
export function removedTypeDimension(
  cls: string,
  values: ReadonlyMap<string, string>,
): { field: string; family: string; step: string } | undefined {
  if (!isRemovedTypeUtility(cls)) return undefined;
  if (cls.startsWith("text-")) {
    const rawStep = cls.slice("text-".length);
    const step =
      rawStep === "base" && !values.has("--font-size-base") && values.has("--font-size-md")
        ? "md"
        : rawStep;
    if (!values.has(`--font-size-${step}`)) return undefined;
    return { field: "size", family: "--font-size", step };
  }
  if (cls.startsWith("tracking-")) {
    return { field: "tracking", family: "--font-tracking", step: suffixAfter(cls, "tracking-") };
  }
  if (cls.startsWith("leading-")) {
    return { field: "leading", family: "--font-leading", step: suffixAfter(cls, "leading-") };
  }
  const step = suffixAfter(cls, "font-");
  for (
    const [field, family] of [["family", "--font-family"], ["weight", "--font-weight"]] as const
  ) {
    if (values.has(`${family}-${step}`)) return { field, family, step };
  }
  return undefined;
}

/** The declared styles in a flat values map, folded back to names. */
const STYLE_PRIORITY: readonly string[] = [
  "body",
  "label",
  "caption",
  "lead",
  "subtitle",
  "heading",
  "title",
  "display",
  "body-emphasized",
  "caption-emphasized",
  "overline",
  "quote",
  "brand",
  "code",
];

/** Custom styles rank ahead of monospace `code`, the last priority entry. */
const CUSTOM_STYLE_RANK = STYLE_PRIORITY.length - 1.5;

function styleRank(name: string): number {
  const idx = STYLE_PRIORITY.indexOf(name);
  return idx !== -1 ? idx : CUSTOM_STYLE_RANK;
}

export function stylesIn(values: ReadonlyMap<string, string>): StyleTuple[] {
  const names = new Set<string>();
  for (const key of values.keys()) {
    if (!key.startsWith("--font-style-")) continue;
    const rest = key.slice("--font-style-".length);
    const dash = rest.lastIndexOf("-");
    if (dash > 0) names.add(rest.slice(0, dash));
  }
  return [...names]
    .sort((a, b) => styleRank(a) - styleRank(b) || a.localeCompare(b))
    .map((name) => {
      const tuple = new Map<string, string>();
      for (const field of STYLE_FIELDS) {
        const value = values.get(`--font-style-${name}-${field}`);
        if (value !== undefined) tuple.set(field, value);
      }
      return { name, values: tuple };
    });
}

/** The style a removed utility means, as the utility to write instead. */
export function suggestTypeStyle(
  cls: string,
  values: ReadonlyMap<string, string>,
  tag?: string,
): string | undefined {
  const dimension = removedTypeDimension(cls, values);
  if (dimension === undefined) return undefined;
  const styles = stylesIn(values);
  if (styles.length === 0) return undefined;
  if (tag !== undefined) {
    const own = elementStyleIn(values, styles, tag);
    if (own !== undefined && styles.some((style) => style.name === own)) {
      return own;
    }
  }
  const removed = values.get(`${dimension.family}-${dimension.step}`);
  const carrying =
    removed === undefined
      ? []
      : styles.filter((style) => style.values.get(dimension.field) === removed);
  const ranked = carrying.length > 0 ? carrying : styles;
  return ranked[0]?.name;
}
