export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface BrandIconMap {
  readonly library: string;
  readonly style: string;
  readonly icons: Readonly<Record<string, string>>;
}

export function mergeBrandIconMaps(
  layers: readonly Record<string, unknown>[],
  starter: BrandIconMap,
): BrandIconMap {
  let library = starter.library;
  let style = starter.style;
  const icons: Record<string, string> = { ...starter.icons };
  for (const layer of layers) {
    if (!isRecord(layer)) continue;
    if (typeof layer["library"] === "string") library = layer["library"] as string;
    if (typeof layer["style"] === "string") style = layer["style"] as string;
    const entries = layer["icons"];
    if (isRecord(entries)) {
      for (const [name, ref] of Object.entries(entries)) {
        if (typeof ref === "string") icons[name] = ref;
      }
    }
  }
  return { library, style, icons };
}

export function brandIconDeclarations(
  prefixes: readonly string[],
  names: ReadonlySet<string>,
  styles: readonly string[],
): string {
  const union = (keys: ReadonlySet<string>): string =>
    [...keys].sort().map((key) => JSON.stringify(key)).join(" | ") || "never";
  const body = [
    `  export type IconName = ${union(names)};`,
    `  export type IconStyle = ${union(new Set(styles))};`,
    "  export function icon(name: IconName, opts?: { style?: IconStyle; size?: string }): string;",
  ];
  return prefixes.flatMap((prefix) => [`declare module "${prefix}/icons" {`, ...body, "}", ""]).join("\n");
}
