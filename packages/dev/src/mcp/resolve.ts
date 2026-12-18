import {
  canonicalProjectRoot,
  listStudioSessionRecords,
  probeStudioSession,
  type StudioSessionRecord,
} from "@spinjs/server";
import { createInProcessSpinClient, createSpinClient, type SpinClient } from "../api/index.ts";

export interface StudioCandidate {
  readonly record: StudioSessionRecord;
  readonly client: SpinClient;
  readonly active: boolean;
}

/** Active page wins; ties break by newest start, then lexicographically by session ID. */
export function chooseStudioCandidate<T extends { readonly record: StudioSessionRecord; readonly active: boolean }>(
  candidates: readonly T[],
): T | undefined {
  return [...candidates].sort((left, right) => {
    if (left.active !== right.active) return left.active ? -1 : 1;
    if (left.record.startedAt !== right.record.startedAt) {
      return right.record.startedAt - left.record.startedAt;
    }
    return left.record.sessionId < right.record.sessionId
      ? -1
      : left.record.sessionId > right.record.sessionId
        ? 1
        : 0;
  })[0];
}

/**
 * Resolve one MCP request's backend. Explicit URLs are pinned exactly; otherwise
 * discover verified Studio sessions for the canonical project root, preferring
 * an active Studio page, and fall back to the in-process project client.
 */
export async function resolveMcpClient(options?: {
  readonly url?: string;
  readonly root?: string;
}): Promise<{ readonly client: SpinClient }> {
  const explicit = options?.url ?? process.env["SPIN_URL"] ?? process.env["SPIN_DAEMON_URL"];
  if (explicit !== undefined) return { client: createSpinClient(explicit) };
  const projectRoot = canonicalProjectRoot(options?.root ?? process.cwd());
  const records = await listStudioSessionRecords();
  const candidates: StudioCandidate[] = [];
  for (const record of records) {
    if (canonicalProjectRoot(record.projectRoot) !== projectRoot) continue;
    const probed = await probeStudioSession(record);
    if (!probed.ok) continue;
    const client = createSpinClient(record.rpcUrl);
    try {
      const status = await client.overlay.status({});
      candidates.push({ record, client, active: status.studioActive });
    } catch {
      // The server disappeared during discovery; let the next request retry.
    }
  }
  const chosen = chooseStudioCandidate(candidates);
  return { client: chosen?.client ?? createInProcessSpinClient(projectRoot) };
}
