/**
 * LSP lifecycle and features over the diagnostics core.
 * Invariant: a failed params parse drops the message; a notification is
 * never answered.
 */

import { createRequire } from "node:module";
import { isAbsolute, resolve } from "node:path";
import { z } from "zod";
import {
  cachedIntegration,
  isExternalIntegrationRoot,
  loadSpinIntegration,
  mergeIntegrationThemes,
} from "@spinjs/server/project";
import type { ThemeVariables } from "@spinjs/diagnostics";
import { readProjectThemes, readProjectThemesAt, themeVariables } from "@spinjs/diagnostics";
import {
  actionsFor,
  completionsAt,
  diagnosticsFor,
  hoverAt,
  type OpenDocument,
  readableLanguage,
} from "./features.ts";
import { isRequest, type LspIncoming, type LspOutgoing } from "./protocol.ts";

const manifest = createRequire(import.meta.url)("@spinjs/dev/package.json") as {
  version?: unknown;
};
const version = typeof manifest.version === "string" ? manifest.version : "0.0.0";

/** JSON-RPC error codes this server emits. */
const METHOD_NOT_FOUND = -32601;
const INTERNAL_ERROR = -32603;

/** Server name advertised in `initialize`. */
const SERVER_NAME = "spin";

/** Result reply under a request id. */
function reply(id: string | number, result: unknown): LspOutgoing {
  return { id, result };
}

/** Error reply under a request id. */
function errorReply(id: string | number, code: number, message: string): LspOutgoing {
  return { id, error: { code, message } };
}

/** A thrown value as a message. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** A `publishDiagnostics` notification for `uri`. */
function publishDiagnostics(uri: string, diagnostics: unknown): LspOutgoing {
  return { method: "textDocument/publishDiagnostics", params: { uri, diagnostics } };
}

/** What the server remembers between messages. */
export interface LspState {
  /** The documents the editor holds open. */
  readonly documents: Map<string, OpenDocument>;
  /** The root the server was started in. */
  readonly root: string;
  /** Active-theme variables, filled once per root. */
  variables?: ThemeVariables;
  /** In-flight variable load; concurrent callers share it. */
  variablesPromise?: Promise<ThemeVariables>;
}

/** A server pointed at a project root, holding no documents. */
export function createState(root: string): LspState {
  return { documents: new Map(), root };
}

/* --------------------------------------------------------------- the params -- */

/** Shared `textDocument` params fragment; unknown fields pass through. */
const TextDocumentRef = z.object({ uri: z.string() }).catchall(z.unknown());
const Position = z.object({ line: z.number(), character: z.number() });
const Range = z.object({ start: Position, end: Position });

const DidOpen = z
  .object({
    textDocument: TextDocumentRef.extend({
      version: z.number().optional(),
      languageId: z.string().optional(),
      text: z.string().optional(),
    }),
  })
  .catchall(z.unknown());

const DidChange = z
  .object({
    textDocument: TextDocumentRef.extend({ version: z.number().optional() }),
    contentChanges: z.array(z.object({ text: z.string() }).catchall(z.unknown())),
  })
  .catchall(z.unknown());

const UriOnly = z.object({ textDocument: TextDocumentRef }).catchall(z.unknown());

const AtPosition = z
  .object({ textDocument: TextDocumentRef, position: Position })
  .catchall(z.unknown());

const AtRange = z
  .object({
    textDocument: TextDocumentRef,
    range: Range,
    context: z
      .object({ diagnostics: z.array(z.unknown()).optional() })
      .catchall(z.unknown())
      .optional(),
  })
  .catchall(z.unknown());

/**
 * One message in, zero or more messages out. A throw becomes an
 * internal-error reply to a request, silence to a notification.
 */
export async function handleMessage(state: LspState, message: LspIncoming): Promise<LspOutgoing[]> {
  try {
    return await dispatch(state, message);
  } catch (error) {
    return isRequest(message) ? [errorReply(message.id, INTERNAL_ERROR, messageOf(error))] : [];
  }
}

async function dispatch(state: LspState, message: LspIncoming): Promise<LspOutgoing[]> {
  switch (message.method) {
    case "initialize": {
      if (!isRequest(message)) return [];
      return [
        {
          id: message.id,
          result: {
            capabilities: {
              textDocumentSync: 1,
              hoverProvider: true,
              completionProvider: { triggerCharacters: ['"', "'", "`", " ", "-"] },
              codeActionProvider: true,
            },
            serverInfo: { name: SERVER_NAME, version },
          },
        },
      ];
    }
    case "initialized":
    case "$/cancelRequest":
      return [];
    case "textDocument/didOpen": {
      const parsed = DidOpen.safeParse(message.params);
      if (!parsed.success) return [];
      const document = parsed.data.textDocument;
      state.documents.set(document.uri, {
        version: document.version ?? 0,
        languageId: document.languageId ?? "",
        text: document.text ?? "",
      });
      return await diagnose(state, document.uri);
    }
    case "textDocument/didChange": {
      const parsed = DidChange.safeParse(message.params);
      if (!parsed.success) return [];
      const held = state.documents.get(parsed.data.textDocument.uri);
      if (held === undefined) return [];
      const text = parsed.data.contentChanges.at(-1)?.text;
      if (text === undefined) return [];
      state.documents.set(parsed.data.textDocument.uri, {
        ...held,
        version: parsed.data.textDocument.version ?? held.version,
        text,
      });
      return await diagnose(state, parsed.data.textDocument.uri);
    }
    case "textDocument/didClose": {
      const parsed = UriOnly.safeParse(message.params);
      if (!parsed.success) return [];
      const uri = parsed.data.textDocument.uri;
      state.documents.delete(uri);
      return [publishDiagnostics(uri, [])];
    }
    case "textDocument/hover": {
      if (!isRequest(message)) return [];
      const parsed = AtPosition.safeParse(message.params);
      if (!parsed.success) return [reply(message.id, null)];
      const held = state.documents.get(parsed.data.textDocument.uri);
      if (held === undefined) return [reply(message.id, null)];
      const hovered = hoverAt(
        parsed.data.textDocument.uri,
        held.text,
        parsed.data.position.line,
        parsed.data.position.character,
        await variablesFor(state),
      );
      return [reply(message.id, hovered ?? null)];
    }
    case "textDocument/completion": {
      if (!isRequest(message)) return [];
      const parsed = AtPosition.safeParse(message.params);
      if (!parsed.success) return [reply(message.id, null)];
      const held = state.documents.get(parsed.data.textDocument.uri);
      if (held === undefined) return [reply(message.id, null)];
      const items = completionsAt(
        parsed.data.textDocument.uri,
        held.text,
        parsed.data.position.line,
        parsed.data.position.character,
        await variablesFor(state),
      );
      return [reply(message.id, { isIncomplete: false, items })];
    }
    case "textDocument/codeAction": {
      if (!isRequest(message)) return [];
      const parsed = AtRange.safeParse(message.params);
      if (!parsed.success) return [reply(message.id, null)];
      const held = state.documents.get(parsed.data.textDocument.uri);
      if (held === undefined) return [reply(message.id, null)];
      const actions = await actionsFor(
        parsed.data.textDocument.uri,
        held,
        parsed.data.range,
      );
      return [reply(message.id, actions)];
    }
    case "shutdown": {
      if (!isRequest(message)) return [];
      return [reply(message.id, null)];
    }
    case "exit":
      return [];
    default: {
      if (!isRequest(message)) return [];
      return [errorReply(message.id, METHOD_NOT_FOUND, `Unknown method "${message.method}".`)];
    }
  }
}

/** Active-theme variables for the server's root, loaded once. */
function variablesFor(state: LspState): Promise<ThemeVariables> {
  if (state.variables !== undefined) return Promise.resolve(state.variables);
  state.variablesPromise ??= (async () => {
    try {
      await loadSpinIntegration(state.root);
    } catch (error) {
      console.error(`[${SERVER_NAME} lsp] failed to load spin integration: ${messageOf(error)}`);
      // A failed load is not cached: the next message retries it.
      state.variablesPromise = undefined;
      throw error;
    }
    const loaded = cachedIntegration(state.root);
    const dsRoot = loaded?.integration.dsRoot;
    const disk = dsRoot === undefined || dsRoot === ""
      ? readProjectThemes(state.root)
      : readProjectThemesAt(isAbsolute(dsRoot) ? dsRoot : resolve(state.root, dsRoot));
    const usesModule = loaded !== undefined && (loaded.source === "module" || loaded.source === "explicit");
    const themes = usesModule
      ? mergeIntegrationThemes(loaded.integration, disk, {
          preserveLocal: !isExternalIntegrationRoot(state.root, loaded.integration),
        })
      : disk;
    state.variables = themeVariables(Object.values(themes));
    return state.variables;
  })();
  return state.variablesPromise;
}

/** The diagnostics for an open document, pushed to the editor. */
async function diagnose(state: LspState, uri: string): Promise<LspOutgoing[]> {
  const held = state.documents.get(uri);
  if (held === undefined) return [];
  if (!readableLanguage(held.languageId)) {
    return [publishDiagnostics(uri, [])];
  }
  try {
    const diagnostics = await diagnosticsFor(uri, held);
    return [publishDiagnostics(uri, diagnostics)];
  } catch {
    // Unreadable document: no diagnostics, server stays alive.
    return [publishDiagnostics(uri, [])];
  }
}
