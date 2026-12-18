/**
 * Primitive contracts, derived live from the typed definitions.
 *
 * Tags, taxonomy, icons, and scaffold tokens come curated from the
 * catalog; variants, reads, and component tokens derive from the
 * definitions themselves, so documentation cannot drift from the calls
 * it documents. There is no second, frozen contract to maintain.
 */
import { describeRecipeCatalog } from "@spinjs/spinnaret/catalog";
import { primitivesCatalog } from "./catalog.ts";
import type { PrimitiveCategory } from "./taxonomy.ts";

/** One primitive's contract with the theme and the docs. */
export interface PrimitiveContract {
  readonly name: string;
  /** The tags the component claims, e.g. `button`. Curated in the catalog. */
  readonly tags: readonly string[];
  /** Variant selections the definition offers, as `axis: value`. */
  readonly variants: readonly string[];
  /** CSS custom properties the definition spends, bare names (`color-primary`). */
  readonly reads: readonly string[];
  /** Component tokens the definition owns (`badge.edge` and friends). */
  readonly component: readonly { path: string; type: string; value: string }[];
  readonly category?: PrimitiveCategory;
  readonly icon?: string;
}

const RECIPE = new Map(
  describeRecipeCatalog({}).primitives.map((primitive) => [primitive.name, primitive]),
);

const CONTRACTS: PrimitiveContract[] = primitivesCatalog().map((entry) => {
  const recipe = RECIPE.get(entry.name);
  return {
    name: entry.name,
    tags: entry.tags,
    variants: recipe?.variants ?? [],
    reads: recipe?.reads ?? [],
    component: recipe?.component ?? [],
    ...(entry.category === undefined ? {} : { category: entry.category }),
    ...(entry.icon === undefined ? {} : { icon: entry.icon }),
  };
});

/** Every primitive's contract, by name. */
export const primitiveContracts: Readonly<Record<string, PrimitiveContract>> =
  Object.fromEntries(CONTRACTS.map((contract) => [contract.name, contract]));

const NATIVE_HTML_TAGS = new Set(["a", "abbr", "address", "area", "article", "aside", "audio", "b", "base", "bdi", "bdo", "blockquote", "body", "br", "button", "canvas", "caption", "cite", "code", "col", "colgroup", "data", "datalist", "dd", "del", "details", "dfn", "dialog", "div", "dl", "dt", "em", "embed", "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hgroup", "hr", "html", "i", "iframe", "img", "input", "ins", "kbd", "label", "legend", "li", "link", "main", "map", "mark", "math", "menu", "meta", "meter", "nav", "noscript", "object", "ol", "optgroup", "option", "output", "p", "picture", "pre", "progress", "q", "rp", "rt", "ruby", "s", "samp", "script", "search", "section", "select", "slot", "small", "source", "span", "strong", "style", "sub", "summary", "sup", "svg", "switch", "table", "tbody", "td", "template", "textarea", "tfoot", "th", "thead", "time", "title", "tr", "track", "u", "ul", "var", "video", "wbr"]);

/**
 * Tags the primitives claim that are not native HTML (`badge`, `prose`,
 * hyphenated custom names): the ones type declarations must introduce.
 * Plain native tags need no declaration.
 */
export function primitiveCustomTags(): string[] {
  return [
    ...new Set(
      CONTRACTS.flatMap((contract) =>
        contract.tags.filter(
          (tag) =>
            !NATIVE_HTML_TAGS.has(tag) &&
            tag !== "a11y" &&
            /^[a-z][a-z0-9-]*$/.test(tag),
        ),
      ),
    ),
  ].sort();
}
