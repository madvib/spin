import type { SpinPluginOptions } from "../plugin/project-sources.ts";
import type { Primitive, TokenRead } from "@spinjs/spinnaret";
import { tokenRefsOf, variantSelections } from "@spinjs/spinnaret/catalog";
import { primitiveDefinitions } from "@spinjs/primitives/definitions";
import { primitivesCatalog } from "@spinjs/primitives/catalog";
import {
  aliasTarget,
  cssVarName,
  expandExtends,
  generateCss,
  indexTree,
  parseTokens,
  toHex,
  type ThemeDocument,
  type TokenIndex,
  type TokenLeaf,
} from "@spinjs/theme";
import {
  axes,
  editorFor,
  valueError,
  type CatalogToken,
  type ElementMatch,
  type PrimitiveCatalog,
  type PrimitiveEntry,
  type TokenCatalog,
  type TokenDetails,
} from "@spinjs/spinnaret/workbench/contract";

type Inspection = NonNullable<SpinPluginOptions["inspection"]>;
type Snapshot = Parameters<Inspection["publish"]>[0];
type ReadAsset = (
  name: string,
  query: URLSearchParams,
) => { type: string; body: string } | undefined;

const primitives = new Map(
  primitiveDefinitions().map(({ name, def }) => [name, variantSelections(def)]),
);

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(asText).join(" ");
  return Object.entries(value as Record<string, unknown>)
    .map(([key, entry]) => `${key} ${asText(entry)}`)
    .join(" · ");
}

function follow(
  value: unknown,
  lookup: (path: string) => TokenLeaf | undefined,
  mode: string,
): unknown {
  let current = value;
  const seen = new Set<string>();
  for (let step = 0; step < 16; step++) {
    const target = aliasTarget(current);
    if (target === null || seen.has(target)) break;
    seen.add(target);
    const next = lookup(target);
    if (!next) break;
    current = next.modes?.[mode] ?? next.value;
  }
  return current;
}

function valueText(
  value: unknown,
  lookup: (path: string) => TokenLeaf | undefined,
  mode: string,
): string {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, entry]) => `${key} ${asText(follow(entry, lookup, mode))}`)
      .join(" · ");
  }
  return asText(follow(value, lookup, mode));
}

let primitiveData: PrimitiveCatalog | undefined;

function primitiveCatalog(): PrimitiveCatalog {
  if (primitiveData) return primitiveData;
  const catalog = new Map(primitivesCatalog().map((entry) => [entry.name, entry]));
  const list: PrimitiveEntry[] = [];
  for (const { name, kind, def } of primitiveDefinitions()) {
    const meta = catalog.get(name);
    const entry: PrimitiveEntry = {
      name,
      kind,
      tags: [...(meta?.tags ?? [])],
      variants: primitives.get(name)!,
      tokens: [],
      ...(meta?.category === undefined ? {} : { category: meta.category }),
      ...(meta?.note === undefined ? {} : { note: meta.note }),
    };
    if ("slots" in def) {
      entry.parts = Object.entries(def.slots as Record<string, Primitive>).map(([part, slot]) => {
        const refs = new Set<string>();
        tokenRefsOf(slot, refs);
        return {
          name: part,
          variants: variantSelections(slot),
          tokens: [...refs].sort(),
        };
      });
    } else {
      const refs = new Set<string>();
      tokenRefsOf(def, refs);
      entry.tokens = [...refs].sort();
    }
    list.push(entry);
  }
  primitiveData = { primitives: list };
  return primitiveData;
}

function index(snapshot: Snapshot) {
  const files = new Map<string, TokenRead[]>();
  const readers = new Map<string, TokenRead[]>();
  const utilities = new Map<string, ElementMatch["reads"]>();
  for (const read of snapshot.reads) {
    const { utility, token, property, variable, state, breakpoint } = read;
    const matches = utilities.get(utility);
    if (!matches)
      utilities.set(utility, [{ utility, token, property, variable, state, breakpoint }]);
    else if (!matches.some((match) => match.token === token))
      matches.push({ utility, token, property, variable, state, breakpoint });
    for (const [map, key] of [
      [files, read.file],
      [readers, read.token],
    ] as const) {
      const rows = map.get(key);
      if (rows) rows.push(read);
      else map.set(key, [read]);
    }
  }
  const cache = new Map<ThemeDocument, TokenIndex>();
  function tokens(documents: Record<string, ThemeDocument>, name: string | null) {
    if (!name || !Object.hasOwn(documents, name)) return;
    const doc = documents[name]!;
    const hit = cache.get(doc);
    if (hit) return hit;
    const parsed = parseTokens(expandExtends(doc));
    if (!parsed.ok) throw new Error(parsed.error);
    const tree = indexTree(parsed.tree);
    cache.set(doc, tree);
    return tree;
  }
  const root = Object.keys(snapshot.themes)[0];
  const json = (data: unknown) => ({ type: "application/json", body: JSON.stringify(data) });

  function catalog(query: URLSearchParams): TokenCatalog | undefined {
    const theme = query.get("theme") ?? root;
    const mode = query.get("mode") ?? "light";
    const palette = query.get("palette") ?? undefined;
    const spacing = query.get("spacing") ?? undefined;
    if (!theme) return undefined;
    const brand = tokens(snapshot.themes, theme);
    if (!brand) return undefined;
    const ink = tokens(snapshot.palettes, palette ?? null);
    const scale = tokens(snapshot.spacings, spacing ?? null);
    const leaves = { ...brand.leaves, ...ink?.leaves, ...scale?.leaves };
    const lookup = (path: string) => leaves[path];
    const rows: CatalogToken[] = [];
    for (const [token, leaf] of Object.entries(leaves)) {
      rows.push({
        token,
        variable: readers.get(token)?.[0]?.variable ?? cssVarName(leaf.path),
        type: String(leaf.type),
        value: valueText(leaf.modes?.[mode] ?? leaf.value, lookup, mode),
      });
    }
    return {
      theme,
      mode,
      ...(palette ? { palette } : {}),
      ...(spacing ? { spacing } : {}),
      tokens: rows,
    };
  }

  function details(query: URLSearchParams): TokenDetails | undefined {
    const token = query.get("token") ?? "";
    if (!token) return undefined;
    const theme = query.get("theme") ?? root;
    const mode = query.get("mode") ?? "light";
    if (!theme) return undefined;
    const brand = tokens(snapshot.themes, theme);
    if (!brand) return undefined;
    const palette = query.get("palette");
    const spacing = query.get("spacing");
    const ink = tokens(snapshot.palettes, palette);
    const scale = tokens(snapshot.spacings, spacing);
    const get = (path: string) => scale?.leaves[path] ?? ink?.leaves[path] ?? brand.leaves[path];
    const leaf = get(token);
    if (!leaf) return undefined;
    const uses = readers.get(token) ?? [];
    const owner =
      leaf === scale?.leaves[token]
        ? `Spacing · ${spacing}`
        : leaf === ink?.leaves[token]
          ? `Palette · ${palette}`
          : `Theme · ${theme}`;
    const value = leaf.modes?.[mode] ?? leaf.value;
    const swatches: TokenDetails["swatches"] = [];
    if (leaf.type === "color") {
      for (const path of [
        "color.primary",
        "color.secondary",
        "color.accent",
        "color.success",
        "color.warning",
        "color.danger",
        "color.text",
        "color.surface",
      ]) {
        const sample = get(path);
        const hex = sample && toHex(follow(sample.modes?.[mode] ?? sample.value, get, mode));
        if (hex && path !== token && !swatches.some((item) => item.value === hex))
          swatches.push({ token: path, value: hex });
      }
    }
    return {
      theme,
      mode,
      owner,
      type: String(leaf.type),
      editor: editorFor(String(leaf.type), token),
      variable: uses[0]?.variable ?? cssVarName(leaf.path),
      value: valueText(value, get, mode),
      swatches,
      readers: uses,
    };
  }

  return (name: string, query: URLSearchParams) => {
    if (name === "reads.json") return json(files.get(query.get("file") ?? "") ?? []);
    if (name === "catalog.json") {
      const data = catalog(query);
      return data && json(data);
    }
    if (name === "primitives.json") return json(primitiveCatalog());
    if (name === "element.json") {
      const classes = (query.get("classes") ?? "").split(/\s+/);
      const element: ElementMatch = { reads: classes.flatMap((key) => utilities.get(key) ?? []) };
      const primitive = classes.find((key) => primitives.has(key));
      if (primitive) {
        const variants = primitives
          .get(primitive)!
          .filter((variant) => classes.includes(`${primitive}--${variant.replace(": ", "-")}`));
        element.primitive = {
          name: primitive,
          variants: variants.map((pair) => pair.split(": ")[1]!),
        };
      }
      return json(element);
    }
    if (name === "preview.css") {
      const token = query.get("token") ?? "";
      const theme = query.get("theme") ?? root;
      if (!theme) return undefined;
      const brand = tokens(snapshot.themes, theme);
      if (!brand) return undefined;
      const ink = tokens(snapshot.palettes, query.get("palette"));
      const scale = tokens(snapshot.spacings, query.get("spacing"));
      const leaf = scale?.leaves[token] ?? ink?.leaves[token] ?? brand.leaves[token];
      if (!leaf) return undefined;
      const value = query.get("value") ?? "";
      if (valueError(editorFor(String(leaf.type), token), value)) return undefined;
      let selector = ":root";
      for (const axis of axes) {
        const key = query.get(axis);
        if (key !== null && !/^[\w-]+$/.test(key)) return undefined;
        selector += key === null ? `:not([data-${axis}])` : `[data-${axis}="${key}"]`;
      }
      const css = generateCss([{ ...leaf, value, modes: undefined }], {
        selector,
        omitModeList: true,
      });
      return { type: "text/css", body: `@layer theme{${css}}` };
    }
    if (name !== "token.json") return undefined;
    const data = details(query);
    return data && json(data);
  };
}

export function snapshotAssets(snapshot: Snapshot): ReadAsset {
  return index(snapshot);
}

export function tokenAssets(module: string) {
  let current: ReadAsset | undefined;
  const inspection: Inspection = {
    module,
    publish(snapshot) {
      current = snapshotAssets(snapshot);
    },
  };
  return { inspection, get: (name: string, query: URLSearchParams) => current?.(name, query) };
}
