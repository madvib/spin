import type { Extractor } from "@unocss/core";

/**
 * The classes a markup's class attribute names.
 *
 * A class attribute may hold a LIST: the classes themselves as a string,
 * and the conditions as an object — `class={["mb-4 text-sm", { "text-primary":
 * focused }]}`. The strings are plain text and uno's own extractor reads
 * them; the object's KEYS are utilities, and uno's extractor reads the
 * attribute's VALUE (an object literal, not a class list) and finds
 * nothing there — a utility nobody extracts has no rule and cannot
 * apply.
 *
 * This extractor reads the keys out of the object form, so the utilities
 * in it are the build's to generate — the same reason the element and
 * type extractors ship.
 */
export const classObjectExtractor: Extractor = {
  name: "spin/class-object",
  order: 0,
  extract({ code }) {
    const out: string[] = [];
    for (const body of classAttributes(code)) {
      for (const name of objectKeysOf(body)) {
        for (const token of name.split(/\s+/)) {
          if (token.length > 0) out.push(token);
        }
      }
    }
    return out;
  },
};

/**
 * The classes inside noun-first part/slot spread style configs:
 * `{...s.Trigger({ base: ["flex", { "text-primary": cond }], open: "hover:(bg-surface border)" })}`.
 */
export const partStyleExtractor: Extractor = {
  name: "spin/part-style",
  order: 0,
  extract({ code }) {
    const out: string[] = [];
    for (const spread of spreadCalls(code)) {
      const styleArg = styleObjectArgOf(spread);
      if (styleArg === undefined) continue;
      for (const valueExpr of styleObjectValues(styleArg)) {
        for (const token of tokensFromStyleValue(valueExpr)) {
          out.push(token);
        }
      }
    }
    return out;
  },
};

const PART_CALL_NAME = /^(?:[A-Za-z_$][\w$]*\.)*[A-Z][A-Za-z0-9]*$/;
const SPREAD_DOMAIN_KEYS: Record<string, true> = {
  needle: true,
  radius: true,
  diameter: true,
  channel: true,
  xChannel: true,
  yChannel: true,
  stage: true,
  action: true,
  after: true,
  last: true,
  axis: true,
  position: true,
  path: true,
  column: true,
  direction: true,
  focusable: true,
  value: true,
};

function skipStringLiteral(code: string, start: number): number {
  const quote = code[start]!;
  let i = start + 1;
  while (i < code.length) {
    if (code[i] === "\\") {
      i += 2;
      continue;
    }
    if (code[i] === quote) return i + 1;
    i++;
  }
  return code.length;
}

function spreadCalls(code: string): string[] {
  const out: string[] = [];
  const pattern = /\{\.\.\./g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < code.length) {
      const ch = code[i]!;
      if (ch === '"' || ch === "'" || ch === "`") {
        i = skipStringLiteral(code, i);
        continue;
      }
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) break;
      }
      i++;
    }
    if (depth !== 0) continue;
    out.push(code.slice(match.index + 4, i).trim());
    pattern.lastIndex = i + 1;
  }
  return out;
}

function splitQuotedTop(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  let i = 0;
  while (i < body.length) {
    const ch = body[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      i = skipStringLiteral(body, i);
      continue;
    }
    if (ch === "{" || ch === "[" || ch === "(") depth++;
    else if (ch === "}" || ch === "]" || ch === ")") depth--;
    else if (ch === "," && depth === 0) {
      const part = body.slice(start, i).trim();
      if (part.length > 0) out.push(part);
      start = i + 1;
    }
    i++;
  }
  const tail = body.slice(start).trim();
  if (tail.length > 0) out.push(tail);
  return out;
}

function styleObjectArgOf(callExpr: string): string | undefined {
  if (!callExpr.endsWith(")")) return undefined;
  const openParen = callExpr.indexOf("(");
  if (openParen <= 0) return undefined;
  const callee = callExpr.slice(0, openParen).trim();
  if (!PART_CALL_NAME.test(callee)) return undefined;
  const args = splitQuotedTop(callExpr.slice(openParen + 1, -1));
  if (args.length === 0) return undefined;
  const candidate = (args.length >= 2 ? args[1] : args[0])?.trim();
  if (candidate === undefined || !candidate.startsWith("{") || !candidate.endsWith("}")) {
    return undefined;
  }
  if (args.length === 1) {
    const entries = splitQuotedTop(candidate.slice(1, -1));
    let hasBase = false;
    let hasDomainKey = false;
    for (const entry of entries) {
      const colon = entry.indexOf(":");
      if (colon < 0) continue;
      const rawKey = entry.slice(0, colon).trim().replace(/^["']|["']$/g, "");
      if (rawKey === "base") hasBase = true;
      if (SPREAD_DOMAIN_KEYS[rawKey] === true) hasDomainKey = true;
    }
    if (hasDomainKey && !hasBase) return undefined;
  }
  return candidate;
}

function styleObjectValues(objLiteral: string): string[] {
  const values: string[] = [];
  for (const entry of splitQuotedTop(objLiteral.slice(1, -1))) {
    let depth = 0;
    let colon = -1;
    let i = 0;
    while (i < entry.length) {
      const ch = entry[i]!;
      if (ch === '"' || ch === "'" || ch === "`") {
        i = skipStringLiteral(entry, i);
        continue;
      }
      if (ch === "{" || ch === "[" || ch === "(") depth++;
      else if (ch === "}" || ch === "]" || ch === ")") depth--;
      else if (ch === ":" && depth === 0) {
        colon = i;
        break;
      }
      i++;
    }
    if (colon >= 0) values.push(entry.slice(colon + 1).trim());
  }
  return values;
}

function expandStyleVariantGroups(classes: string): string {
  const GROUP = /([^\s:"'()]+):\(([^()]*)\)/g;
  let prev = classes;
  for (let depth = 0; depth < 5; depth++) {
    const next = prev.replace(GROUP, (_match, prefix: string, body: string) =>
      body
        .split(/\s+/)
        .filter((item) => item.length > 0)
        .map((item) => `${prefix}:${item}`)
        .join(" ")
    );
    if (next === prev) return next;
    prev = next;
  }
  return prev;
}

function tokensFromStyleValue(expr: string): string[] {
  const out: string[] = [];
  const push = (raw: string): void => {
    for (const token of expandStyleVariantGroups(raw).split(/\s+/)) {
      if (token.length > 0) out.push(token);
    }
  };
  if (expr.startsWith("[")) {
    for (const item of splitQuotedTop(expr.slice(1, -1))) {
      if (
        (item.startsWith('"') && item.endsWith('"')) ||
        (item.startsWith("'") && item.endsWith("'")) ||
        (item.startsWith("`") && item.endsWith("`"))
      ) {
        push(item.slice(1, -1));
      } else if (item.startsWith("{")) {
        for (const key of objectKeysOf(item)) push(key);
      }
    }
    return out;
  }
  if (expr.startsWith("{")) {
    for (const key of objectKeysOf(expr)) push(key);
    return out;
  }
  for (const m of expr.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)) {
    const lit = m[1] ?? m[2] ?? m[3];
    if (lit !== undefined && lit.length > 0) push(lit);
  }
  return out;
}

/** The value of every class attribute, braces balanced: a class
 * attribute's value may hold an object, which has braces of its own. */
function classAttributes(code: string): string[] {
  const out: string[] = [];
  const pattern = /class=\{/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    const open = match.index + match[0].length;
    let depth = 1;
    let i = open;
    for (; i < code.length; i++) {
      const ch = code[i];
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) break;
      }
    }
    if (depth !== 0) continue;
    out.push(code.slice(open, i));
    pattern.lastIndex = i;
  }
  return out;
}

/** The keys of the objects in a class attribute's value: the classes the
 * conditions guard. A string in a VALUE is not a class — a ternary's
 * arms are values — so only the keys count. */
function objectKeysOf(body: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < body.length) {
    if (body[i] !== "{") {
      i++;
      continue;
    }
    // The object literal's own extent.
    let depth = 0;
    let j = i;
    for (; j < body.length; j++) {
      if (body[j] === "{") depth++;
      else if (body[j] === "}") {
        depth--;
        if (depth === 0) break;
      }
    }
    if (depth !== 0) break;
    for (const entry of splitEntries(body.slice(i + 1, j))) {
      const colon = entry.indexOf(":");
      if (colon < 0) continue;
      const key = entry.slice(0, colon).trim();
      const name = /^"([^"]*)"$|^'([^']*)'$/.exec(key);
      if (name !== null) out.push(name[1] ?? name[2] ?? "");
    }
    i = j + 1;
  }
  return out.filter((name) => name.length > 0);
}

/** The entries of an object literal, at its top level. */
function splitEntries(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i <= body.length; i++) {
    const ch = body[i];
    if (ch === "{" || ch === "[" || ch === "(") depth++;
    else if (ch === "}" || ch === "]" || ch === ")") depth--;
    else if ((ch === "," && depth === 0) || i === body.length) {
      const entry = body.slice(start, i).trim();
      if (entry.length > 0) out.push(entry);
      start = i + 1;
    }
  }
  return out;
}

/**
 * Element names as tokens.
 *
 * uno's default extractor reads class attributes, so a classless primitive
 * like `<button>` produces no token and no rule can style it. This extractor
 * turns every element name in the markup into a token, so `<button>` becomes
 * `button` and matches the button's base rule.
 *
 * It ships with the preset rather than being opt-in because a classless
 * primitive is the point: `<button>` must work with no class at all. It only
 * matches the `<tag` form, so it never collides with class extraction — a
 * page using only classes extracts exactly what it did before, and a token
 * the element extractor adds that no rule matches is simply ignored. uno
 * deduplicates the tokens an extractor returns, so duplicates here are free.
 */
export const elementExtractor: Extractor = {
  name: "spin/element",
  order: 0,
  extract({ code }) {
    return [...code.matchAll(/<([a-z][a-z0-9-]*)[\s/>]/g)]
      .map((match) => match[1] as string);
  },
};

/**
 * `type="…"` values as tokens.
 *
 * The element extractor turns `<input type="checkbox">` into `input`, and the
 * default extractor turns the attribute into `checkbox` — but NOT
 * `type="radio"`, which it consumes for its own purposes and never emits. So a
 * radio rule has no token to match and cannot fire, however it is written.
 * Measured: `type='checkbox'` yields `checkbox`; `type='radio'` yields nothing
 * at all, and neither does a bare `radio` class or a `<radio>` tag.
 *
 * Extracting it here is what makes `<input type="radio">` and `<radio>` the
 * same thing to the generator. It ships with the preset for the same reason
 * the element extractor does — a classless primitive is the point, and a radio
 * that only works if you remember a class is not classless.
 */
export const typeExtractor: Extractor = {
  name: "spin/type",
  order: 0,
  extract({ code }) {
    return [...code.matchAll(/type=["']([a-z]+)["']/g)]
      .map((match) => match[1] as string);
  },
};

