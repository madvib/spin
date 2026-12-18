/** Pure syntax: source text in, IR or display text out. */
export { matchBrace, skipQuoted } from "./braces.ts";
export {
  type CodeToken,
  type CodeTokenType,
  formatExampleHtml,
  tokenizeHtml,
} from "./display.ts";
export { expandVariantGroups } from "./expand-groups.ts";
export {
  classAttrOf,
  classTokens,
  classTokensOf,
  spreadStyleEntries,
  spreadStyleTokens,
  type SpreadStyleEntry,
} from "./classes.ts";
export {
  extractScript,
  type ScriptCall,
  type ScriptConsume,
  type ScriptDrop,
  type ScriptHelperCall,
  type StrippedScript,
  stripScript,
} from "./script-block.ts";
export { extractStyle, type StyleBlock } from "./style-block.ts";
export type {
  ActionUse,
  Attr,
  AttrValue,
  ComponentIr,
  Diagnostic,
  ElementNode,
  EventBinding,
  ForNode,
  Node,
  SpreadUse,
  TextNode,
} from "./ir.ts";
export { parse } from "./parse.ts";
export { ParseError } from "./ir.ts";
