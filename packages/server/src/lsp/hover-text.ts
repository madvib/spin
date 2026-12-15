const SKIP_TEXTS = new Set([
  "any",
  "unknown",
  "TokenRef",
  "string",
  "number",
  "boolean",
  "void",
  "never",
]);
const BARE_TYPE_NAME = /^[A-Z][A-Za-z0-9]*$/;
const DOM_TYPE =
  /^(?:HTML|SVG)[A-Za-z]*Element\b|^(?:Document|Window|Element|Node|Event|DOMStringMap|NamedNodeMap|NodeList|HTMLCollection|CSSStyleDeclaration|DOMTokenList|FileList|File|Blob|URL|DOMRect)\b/;
const MAX_TEXT = 480;

/**
 * LSP hover payload → tip text (`signature`, or `signature\n\ndocs`).
 * Markdown payloads fence the signature separately from docs; plaintext
 * payloads split on blank lines. Noise (property segments, DOM types,
 * bare type names, object dumps) returns null.
 */
export function normalizeHoverValue(value: string): string | null {
  const fenced = /^```\w*\n([\s\S]*?)```\n?([\s\S]*)$/.exec(value.trim());
  const paragraphs = fenced !== null ? [fenced[1]!, fenced[2] ?? ""] : value.split(/\n\n+/);
  let sig = (paragraphs[0] ?? "").replace(/\s*\n\s*/g, " ").trim();
  if (sig.startsWith("(property)")) return null;
  sig = sig.replace(/^\([^)]*\)\s*/, "");
  sig = sig.replace(/^(const|let|var|function|class|interface|type|enum|namespace)\s+/, "");
  sig = sig.replace(/\s+import [\w$]+$/, "");
  sig = sig.replace(/^([\w$][\w$.[\]"']*): \(/, "$1(");
  if (sig === "" || sig.length > MAX_TEXT) return null;
  if (sig.startsWith("import ") && !sig.includes("(")) return null;
  if (SKIP_TEXTS.has(sig) || BARE_TYPE_NAME.test(sig)) return null;
  if (/^[\w$]+: (string|number|boolean|unknown|any|void|never|object|symbol|bigint)$/.test(sig)) return null;
  if (sig.startsWith("{") || sig.startsWith("[") || /: \{\s*readonly/.test(sig)) return null;
  if (DOM_TYPE.test(sig)) return null;
  const colon = sig.indexOf(": ");
  if (colon > 0 && DOM_TYPE.test(sig.slice(colon + 2).trim())) return null;
  const docs = paragraphs.slice(1).join("\n\n").trim();
  return docs === "" ? sig : `${sig}\n\n${docs}`;
}
