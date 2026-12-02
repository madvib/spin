import postcss from "postcss";
import selectorParser from "postcss-selector-parser";

export interface DerivedTrigger {
  readonly trigger: string;
  readonly classTrigger: boolean;
}

const parser = selectorParser();

function parseAst(selector: string): selectorParser.Root {
  return parser.astSync(selector);
}

/** Split a CSS selector list into trimmed top-level branches. */
export function splitSelectorList(selector: string): string[] {
  return parseAst(selector)
    .nodes.map((branch) => branch.toString().trim())
    .filter((branch) => branch !== "");
}

/** Resolve a nested CSS rule selector against its enclosing selector. */
export function combineNestedSelector(outer: string, inner: string): string {
  const outerRoot = parseAst(outer);
  const innerRoot = parseAst(inner);
  const out: string[] = [];

  for (const outerBranch of outerRoot.nodes) {
    const outerText = outerBranch.toString().trim();
    if (outerText === "") continue;
    const hasCombinator = outerBranch.nodes.some((n) => n.type === "combinator");
    const wrappedOuter = hasCombinator ? `:is(${outerText})` : outerText;

    for (const innerBranch of innerRoot.nodes) {
      let hasNesting = false;
      innerBranch.walkNesting(() => {
        hasNesting = true;
      });
      if (!hasNesting) {
        const innerText = innerBranch.toString().trim();
        if (innerText !== "") out.push(`${outerText} ${innerText}`);
        continue;
      }
      const cloned = innerBranch.clone() as selectorParser.Selector;
      cloned.walkNesting((nesting) => {
        const replacement = parseAst(wrappedOuter).first!.first!;
        const nodes = parseAst(wrappedOuter).first!.nodes;
        if (nodes.length === 1 && replacement) {
          nesting.replaceWith(replacement);
        } else {
          nesting.replaceWith(...nodes);
        }
      });
      const combined = cloned.toString().trim();
      if (combined !== "") out.push(combined);
    }
  }

  return out.join(", ");
}

/** Whether a variant selector suffix reaches past the element itself via combinators. */
export function reachesPast(suffix: string): boolean {
  const ast = parseAst(suffix);
  return ast.nodes.some((branch) =>
    branch.nodes.some((node) => node.type === "combinator"),
  );
}
function unquoteAttr(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    return raw.slice(1, -1);
  }
  return raw;
}

function deriveBranchTriggers(
  branch: selectorParser.Selector,
  root: string,
): DerivedTrigger[] {
  let classToken: string | undefined;
  let roleToken: string | undefined;
  let typeToken: string | undefined;
  let tagToken: string | undefined;

  for (const node of branch.nodes) {
    if (node.type === "class") {
      if (classToken === undefined || classToken === root) {
        classToken = node.value;
      }
    } else if (node.type === "attribute") {
      if (node.attribute === "role" && roleToken === undefined) {
        const val = unquoteAttr(node.value);
        if (val !== undefined && /^[A-Za-z0-9_-]+$/.test(val)) {
          roleToken = val;
        }
      } else if (node.attribute === "type" && typeToken === undefined) {
        const val = unquoteAttr(node.value);
        if (val !== undefined && /^[A-Za-z]+$/.test(val)) {
          typeToken = val;
        }
      }
    } else if (node.type === "tag" && tagToken === undefined) {
      if (/^[a-z][a-z0-9-]*$/.test(node.value)) {
        tagToken = node.value;
      }
    }
  }

  if (classToken !== undefined) return [{ trigger: classToken, classTrigger: true }];
  if (roleToken !== undefined) return [{ trigger: roleToken, classTrigger: false }];
  if (typeToken !== undefined) return [{ trigger: typeToken, classTrigger: false }];
  if (tagToken !== undefined) return [{ trigger: tagToken, classTrigger: false }];

  // Inspect the trailing compound for `:is(...)` / `:where(...)` wrapped tags/classes.
  let lastCombinator = -1;
  for (let i = 0; i < branch.nodes.length; i++) {
    if (branch.nodes[i]!.type === "combinator") lastCombinator = i;
  }
  const subjectNodes = branch.nodes.slice(lastCombinator + 1);
  const leadPseudo = subjectNodes.find((n) => n.type === "pseudo");
  if (
    leadPseudo !== undefined &&
    (leadPseudo.value === ":is" || leadPseudo.value === ":where")
  ) {
    const tags: DerivedTrigger[] = [];
    for (const innerBranch of leadPseudo.nodes) {
      const cls = innerBranch.nodes.find((n) => n.type === "class");
      if (cls !== undefined) {
        return [{ trigger: cls.value, classTrigger: true }];
      }
      const lead = innerBranch.nodes.find((n) => n.type !== "comment");
      if (lead !== undefined && lead.type === "tag" && /^[a-z][a-z0-9-]*$/.test(lead.value)) {
        tags.push({ trigger: lead.value, classTrigger: false });
      }
    }
    if (tags.length > 0) return tags;
  }

  const trimmed = branch.toString().trim();
  if (trimmed.startsWith("[aria-busy")) return [{ trigger: "aria-busy", classTrigger: false }];
  if (trimmed.startsWith("[aria-controls")) return [{ trigger: "aria-controls", classTrigger: false }];
  return [{ trigger: root, classTrigger: false }];
}

/** The trigger tokens that emit a selector block (one per comma branch when distinct). */
export function deriveTriggers(selector: string, root: string): DerivedTrigger[] {
  const ast = parseAst(selector);
  const results = ast.nodes.flatMap((branch) => deriveBranchTriggers(branch, root));
  const specific = results.filter((entry) => entry.trigger !== root || entry.classTrigger);
  const chosen = specific.length > 0 ? specific : results;
  const seen = new Set<string>();
  const deduped: DerivedTrigger[] = [];
  for (const entry of chosen) {
    if (seen.has(entry.trigger)) continue;
    seen.add(entry.trigger);
    deduped.push(entry);
  }
  return deduped;
}

function compoundHasTag(nodes: selectorParser.Node[]): boolean {
  for (const n of nodes) {
    if (n.type === "tag") return true;
    if (n.type === "pseudo" && (n.value === ":is" || n.value === ":where")) {
      if (n.nodes.some((inner) => compoundHasTag(inner.nodes))) return true;
    }
  }
  return false;
}

/**
 * Global root identities claimed by a selector (e.g. `tag:button`, `class:.panel`,
 * `tag:input[type=checkbox]`). Descendant-scoped and variant-qualified rules
 * do not clash across unrelated elements.
 */
export function extractRootClaims(selector: string): string[] {
  const claims: string[] = [];
  let ast: selectorParser.Root;
  try {
    ast = parseAst(selector);
  } catch {
    return claims;
  }

  for (const branch of ast.nodes) {
    if (branch.nodes.some((n) => n.type === "combinator")) continue;
    const walkCompound = (nodes: selectorParser.Node[], outerTag: boolean): void => {
      const hasTag = outerTag || compoundHasTag(nodes);
      const tags: string[] = [];
      const classes: string[] = [];
      const attrs: string[] = [];
      let sawIsWhere = false;

      for (const n of nodes) {
        if (n.type === "tag") tags.push(n.value);
        else if (n.type === "class") classes.push(n.value);
        else if (n.type === "attribute" && (n.attribute === "type" || n.attribute === "role")) {
          attrs.push(`[${n.attribute}=${unquoteAttr(n.value) ?? "*"}]`);
        }
      }

      for (const n of nodes) {
        if (n.type === "pseudo" && (n.value === ":is" || n.value === ":where")) {
          if (sawIsWhere) continue;
          sawIsWhere = true;
          for (const inner of n.nodes) {
            if (!inner.nodes.some((x) => x.type === "combinator")) {
              walkCompound(inner.nodes, hasTag || classes.length > 0);
            }
          }
        }
      }

      if (tags.length > 0 && classes.length === 0 && attrs.length === 0) {
        for (const t of tags) claims.push(`tag:${t}`);
      } else if (tags.length > 0 && attrs.length > 0 && classes.length === 0) {
        for (const t of tags) claims.push(`tag:${t}${attrs.sort().join("")}`);
      } else if (!hasTag && classes.length > 0) {
        claims.push(`class:.${classes[0]}`);
      }
    };

    walkCompound(branch.nodes, false);
  }

  return [...new Set(claims)];
}

export interface ClaimedSheetSelectors {
  readonly root: string;
  readonly selectors: readonly string[];
}

/** Fail loudly when two active primitive sheets claim the same root selector identity. */
export function checkSheetCollisions(sheets: readonly ClaimedSheetSelectors[]): void {
  const owners = new Map<string, string>();
  for (const sheet of sheets) {
    const claimedInSheet = new Set<string>();
    for (const selector of sheet.selectors) {
      for (const claim of extractRootClaims(selector)) {
        claimedInSheet.add(claim);
      }
    }
    for (const claim of claimedInSheet) {
      const existing = owners.get(claim);
      if (existing !== undefined && existing !== sheet.root) {
        throw new Error(
          `spin/primitives(${sheet.root}): selector claims "${claim}" which is already claimed by "${existing}"`,
        );
      }
      owners.set(claim, sheet.root);
    }
  }
}

const CLASS_ONLY_ROOTS: Record<string, true> = {
  a11y: true,
  breadcrumbs: true,
  icon: true,
  join: true,
  panel: true,
  skeleton: true,
  stat: true,
};

const PROSE_TAGS: Record<string, true> = {
  a: true,
  abbr: true,
  b: true,
  blockquote: true,
  code: true,
  dd: true,
  dl: true,
  dt: true,
  figcaption: true,
  figure: true,
  h1: true,
  h2: true,
  h3: true,
  h4: true,
  h5: true,
  h6: true,
  li: true,
  ol: true,
  p: true,
  pre: true,
  samp: true,
  small: true,
  strong: true,
  sub: true,
  sup: true,
  ul: true,
};

function branchFirstTag(branch: selectorParser.Selector): string | undefined {
  for (const n of branch.nodes) {
    if (n.type === "combinator") return undefined;
    if (n.type === "tag") return n.value;
  }
  return undefined;
}

function rewriteBranchToClassMode(branch: selectorParser.Selector, root: string): string | undefined {
  const raw = branch.toString().trim();
  if (raw === "") return undefined;
  if (CLASS_ONLY_ROOTS[root] === true) return raw;

  if (root === "button") {
    // Rewrite `:is(button:where(:not([role])), :where([type="submit"], ...))` and bare `button`
    const cloned = branch.clone() as selectorParser.Selector;
    const lead = cloned.nodes[0];
    if (lead !== undefined && lead.type === "pseudo" && lead.value === ":is") {
      const innerText = lead.toString();
      if (innerText.includes("button:where") || innerText.includes('[role="button"]')) {
        lead.replaceWith(selectorParser.className({ value: "button" }));
        return cloned.toString().trim();
      }
    }
    if (lead !== undefined && lead.type === "tag" && lead.value === "button") {
      lead.replaceWith(selectorParser.className({ value: "button" }));
      return cloned.toString().trim();
    }
    if (lead !== undefined && lead.type === "attribute") {
      const attr = lead.attribute;
      if (attr === "role" && unquoteAttr(lead.value) === "button") {
        return ".button";
      }
      if (attr === "type" && unquoteAttr(lead.value) === "reset") {
        lead.replaceWith(
          selectorParser.className({ value: "button" }),
          selectorParser.attribute({ attribute: "type", operator: "=", value: "reset", quoteMark: '"', raws: {} }),
        );
        return cloned.toString().trim();
      }
    }
    return raw;
  }

  if (root === "checkbox" || root === "radio" || root === "range" || root === "switch") {
    const cloned = branch.clone() as selectorParser.Selector;
    const nodes = cloned.nodes;
    // Collapse leading `input[type=...](:not([role])|[role="switch"])` to `.checkbox`/`.radio`/`.range`/`.switch`
    if (nodes[0]?.type === "tag" && nodes[0].value === "input") {
      let removeUntil = 1;
      while (removeUntil < nodes.length) {
        const cur = nodes[removeUntil]!;
        if (cur.type === "attribute" && (cur.attribute === "type" || cur.attribute === "role")) {
          removeUntil++;
          continue;
        }
        if (cur.type === "pseudo" && cur.value === ":not" && cur.toString().includes("[role]")) {
          removeUntil++;
          continue;
        }
        break;
      }
      if (removeUntil > 1) {
        for (let i = removeUntil - 1; i >= 1; i--) nodes[i]!.remove();
        nodes[0]!.replaceWith(selectorParser.className({ value: root }));
        return cloned.toString().trim();
      }
    }
    return raw;
  }

  if (root === "field") {
    if (raw.includes(':is(input[type="range"]')) return undefined;
    const cloned = branch.clone() as selectorParser.Selector;
    const lead = cloned.nodes[0];
    if (lead !== undefined && lead.type === "pseudo" && (lead.value === ":is" || lead.value === ":where")) {
      const text = lead.toString();
      if (text.includes("input") || text.includes("textarea") || text.includes("select")) {
        lead.replaceWith(selectorParser.className({ value: "field" }));
        return cloned.toString().trim();
      }
    }
    if (lead !== undefined && lead.type === "tag" && lead.value === "input") {
      let removeUntil = 1;
      while (
        removeUntil < cloned.nodes.length &&
        cloned.nodes[removeUntil]!.type === "pseudo" &&
        (cloned.nodes[removeUntil] as selectorParser.Pseudo).value === ":not"
      ) {
        removeUntil++;
      }
      for (let i = removeUntil - 1; i >= 1; i--) cloned.nodes[i]!.remove();
      cloned.nodes[0]!.replaceWith(selectorParser.className({ value: "field" }));
      return cloned.toString().trim();
    }
    return raw;
  }

  if (root === "table") {
    const leadTag = branchFirstTag(branch);
    if (leadTag === "table") {
      const cloned = branch.clone() as selectorParser.Selector;
      cloned.nodes[0]!.replaceWith(selectorParser.className({ value: "table" }));
      return cloned.toString().trim();
    }
    if (leadTag === "th" || leadTag === "td" || leadTag === "caption" || raw.startsWith(":is(td, th)")) {
      return `.table ${raw}`;
    }
    return raw;
  }

  if (root === "prose") {
    const leadTag = branchFirstTag(branch);
    if (leadTag === "body" || leadTag === "prose") {
      const cloned = branch.clone() as selectorParser.Selector;
      cloned.nodes[0]!.replaceWith(selectorParser.className({ value: "prose" }));
      return cloned.toString().trim();
    }
    const proseScope = /^:(?:is|where)\(prose\)/;
    if (proseScope.test(raw)) {
      return raw.replace(proseScope, ".prose");
    }
    if (leadTag !== undefined && PROSE_TAGS[leadTag] === true) {
      return `.prose ${raw}`;
    }
    return raw;
  }

  if (root === "card") {
    const leadTag = branchFirstTag(branch);
    if (leadTag !== undefined && (leadTag === "card" || leadTag.startsWith("card-"))) {
      const cloned = branch.clone() as selectorParser.Selector;
      cloned.nodes[0]!.replaceWith(selectorParser.className({ value: leadTag }));
      return cloned.toString().trim();
    }
    return raw;
  }

  // Single-element tag primitives (`alert`, `badge`, `details`, `dialog`, `fieldset`, `hr`, `kbd`, `label`, `meter`, `progress`, `swatch`, `tooltip`)
  const leadTag = branchFirstTag(branch);
  if (leadTag === root) {
    const cloned = branch.clone() as selectorParser.Selector;
    cloned.nodes[0]!.replaceWith(selectorParser.className({ value: root }));
    return cloned.toString().trim();
  }
  return raw;
}

/** Rewrite tag-first primitive selectors into class-opt-in selectors (`.button`, `.table`, `.prose`, ...). */
export function transformSelectorToClassMode(selector: string, root: string): string {
  if (CLASS_ONLY_ROOTS[root] === true) return selector;
  const ast = parseAst(selector);
  const rewritten: string[] = [];
  for (const branch of ast.nodes) {
    const next = rewriteBranchToClassMode(branch, root);
    if (next !== undefined && next !== "") rewritten.push(next);
  }
  return rewritten.join(", ");
}

/** Transform an entire primitive CSS sheet into Pico-style class mode (`<button class="button">`). */
export function transformSheetToClassMode(css: string, root: string): string {
  if (CLASS_ONLY_ROOTS[root] === true) return css;
  const ast = postcss.parse(css, { from: root });
  ast.walkRules((rule) => {
    if (rule.parent?.type === "atrule" && rule.parent.name.toLowerCase() === "keyframes") return;
    const next = transformSelectorToClassMode(rule.selector, root);
    if (next === "") rule.remove();
    else rule.selector = next;
  });
  return ast.toString();
}
