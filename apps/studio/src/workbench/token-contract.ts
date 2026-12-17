import type { TokenRead } from "@spinjs/spinnaret";

export const axes = ["theme", "mode", "palette", "spacing"] as const;

export type Declaration = Omit<TokenRead, "file" | "line"> &
  Partial<Pick<TokenRead, "file" | "line">>;

export interface ElementMatch {
  primitive?: { name: string; variants: string[] };
  reads: Declaration[];
}

type EditorKind =
  | "color"
  | "dimension"
  | "duration"
  | "fontFamily"
  | "fontWeight"
  | "number"
  | "readonly";

export function editorFor(type: string, token: string): EditorKind {
  switch (type) {
    case "color":
      return "color";
    case "dimension":
      return /(^|\.)(leading|line-height)(\.|$)/.test(token) ? "number" : "dimension";
    case "duration":
      return "duration";
    case "fontFamily":
      return "fontFamily";
    case "fontWeight":
      return "fontWeight";
    case "number":
      return "number";
    default:
      return "readonly";
  }
}

export interface TokenDetails {
  theme: string;
  mode: string;
  owner: string;
  type: string;
  editor: EditorKind;
  variable: string;
  value: string;
  swatches: { token: string; value: string }[];
  readers: TokenRead[];
}

export interface CatalogToken {
  token: string;
  variable: string;
  type: string;
  value: string;
}

export interface TokenCatalog {
  theme: string;
  mode: string;
  palette?: string;
  spacing?: string;
  tokens: CatalogToken[];
}

export interface PrimitivePart {
  name: string;
  variants: string[];
  tokens: string[];
}

export interface PrimitiveEntry {
  name: string;
  kind: "primitive" | "slot";
  category?: string;
  note?: string;
  tags: string[];
  variants: string[];
  tokens: string[];
  parts?: PrimitivePart[];
}

export interface PrimitiveCatalog {
  primitives: PrimitiveEntry[];
}

export function valueError(type: string, value: string) {
  switch (type) {
    case "color":
      return /^#[a-f\d]{6}([a-f\d]{2})?$/i.test(value)
        ? undefined
        : "Use a six- or eight-digit hex color.";
    case "dimension":
      return /^-?(?:0|(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|%))$/.test(value)
        ? undefined
        : "Enter a length in px, rem, em or %.";
    case "duration":
      return /^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/.test(value)
        ? undefined
        : "Enter a duration in ms or s.";
    case "fontFamily": {
      return value
        .split(",")
        .every((name) => /^(?:[\w-]+(?: +[\w-]+)*|"[\w .-]+"|'[\w .-]+')$/.test(name.trim()))
        ? undefined
        : "Use font names, commas and balanced quotes.";
    }
    case "fontWeight":
      return /^(?:normal|bold|bolder|lighter|[1-9]\d{0,2}|1000)$/.test(value)
        ? undefined
        : "Use a weight from 1 to 1000 or a keyword.";
    case "number":
      return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value) ? undefined : "Enter a number.";
    default:
      return "Read only";
  }
}
