import { parseSync } from "oxc-parser";

export interface IdentifierSpan {
  readonly start: number;
  readonly end: number;
}

const DECLARERS = new Set([
  "VariableDeclarator",
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);

/**
 * Identifier spans worth a hover request: every reference and property
 * segment outside import declarations, declaration bindings, and object
 * literal keys. Unparseable text yields no spans.
 */
export function findIdentifiers(text: string, filename: string): IdentifierSpan[] {
  let program: unknown;
  try {
    program = (parseSync(filename, text, { sourceType: "module" }) as { program?: unknown }).program;
  } catch {
    return [];
  }
  const out: IdentifierSpan[] = [];
  const visit = (value: unknown, parentType: string, inImport: boolean, binding: boolean, parentKey = ""): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, parentType, inImport, binding, parentKey);
      return;
    }
    if (value === null || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    const type = typeof node.type === "string" ? node.type : "";
    const childInImport = inImport || type === "ImportDeclaration";
    if (
      type === "Identifier" &&
      !childInImport &&
      !binding &&
      parentType !== "ImportSpecifier" &&
      parentType !== "ExportSpecifier" &&
      !(parentType === "Property" && parentKey === "key")
    ) {
      const start = node.start;
      const end = node.end;
      if (typeof start === "number" && typeof end === "number") out.push({ start, end });
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === "loc") continue;
      const childBinding =
        binding || ((key === "id" || key === "params") && DECLARERS.has(type));
      visit(child, type, childInImport, childBinding, key);
    }
  };
  visit(program, "", false, false);
  out.sort((a, b) => a.start - b.start);
  return out;
}
