/**
 * Minimal oRPC client for the workbench bundle: POST `<rpc>/<path>` with
 * `{ json: input }`, answered with `{ json: output }`. The typed client
 * lives in @spinjs/dev, which this bundle must not import.
 */
export async function spinRpc<T>(path: string, input: unknown): Promise<T> {
  const response = await fetch(new URL(path, new URL("../rpc/", import.meta.url)), {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ json: input }),
  });
  const body = (await response.json().catch(() => undefined)) as
    | { json: T }
    | undefined;
  if (!response.ok) {
    const message = (body?.json as { message?: string } | undefined)?.message;
    throw new Error(message ?? `Request failed (${response.status})`);
  }
  return body!.json;
}
