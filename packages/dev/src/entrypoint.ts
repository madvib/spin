/** Shared plumbing for the stdio entrypoints (MCP, LSP): flags and failure exit. */

/** The value after `--name` in `argv`, or undefined when the flag is absent. */
export function flagValue(argv: readonly string[], name: string): string | undefined {
  const at = argv.indexOf(name);
  return at >= 0 ? argv[at + 1] : undefined;
}

/** Report a failure on stderr — stdout is the protocol channel — and exit 1. */
export function fail(error: unknown): never {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
