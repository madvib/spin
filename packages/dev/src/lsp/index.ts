/** The editor surface: hover, completion, and diagnostics — the server holds open documents; every question goes to the shared checks. */

export {
  actionsFor,
  completionsAt,
  diagnosticsFor,
  filePathOf,
  hoverAt,
  type LspAction,
  type LspCompletion,
  type LspDiagnostic,
  type OpenDocument,
  readableLanguage,
  suggestionFor,
  wordAt,
} from "./features.ts";
export {
  createState,
  handleMessage,
  type LspState,
} from "./server.ts";
export {
  encodeFrame,
  isRequest,
  type LspIncoming,
  type LspOutgoing,
  readFrames,
} from "./protocol.ts";
