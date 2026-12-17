/**
 * Local setup sessions: the capability and review records behind `spin init`'s
 * Studio handoff. Only a loopback, same-origin request holding the capability
 * reaches a setup procedure; a normal daemon or MCP has no active session.
 */

import type { SetupChoices, SetupPlan } from "./schema.ts";

export interface StoredReview {
  readonly id: string;
  readonly capability: string;
  readonly root: string;
  readonly target: string;
  readonly choices: SetupChoices;
  readonly plan: SetupPlan;
  consumed: boolean;
}

export interface SetupSession {
  readonly capability: string;
  readonly launchRoot: string;
  cancelled: boolean;
  readonly reviews: Map<string, StoredReview>;
}

let activeSession: SetupSession | undefined;
const fallbackReviews = new Map<string, StoredReview>();
let cancelListener: (() => void) | undefined;

/** Register the launcher's clean-exit hook for an explicit browser cancel. */
export function onSetupCancel(listener: (() => void) | undefined): void {
  cancelListener = listener;
}

export function notifySetupCancel(): void {
  const listener = cancelListener;
  cancelListener = undefined;
  listener?.();
}

function isLoopbackHostname(hostname: string): boolean {
  const value = hostname.replace(/^\[|\]$/g, "");
  return value === "localhost" || value === "127.0.0.1" || value === "::1";
}

function requestOf(context: unknown): Request | undefined {
  if (typeof context !== "object" || context === null || !("request" in context)) return undefined;
  const request = context.request;
  return request instanceof Request ? request : undefined;
}

/** Start the one local setup session; returns its unguessable capability. */
export async function startSetupSession(root: string): Promise<{ capability: string }> {
  const { randomBytes } = await import("node:crypto");
  const capability = randomBytes(24).toString("base64url");
  activeSession = {
    capability,
    launchRoot: root,
    cancelled: false,
    reviews: new Map(),
  };
  return { capability };
}

export function endSetupSession(): void {
  activeSession = undefined;
}

export function setupSession(): SetupSession | undefined {
  return activeSession;
}

export function registerSetupReview(review: StoredReview): void {
  if (activeSession === undefined) {
    fallbackReviews.set(review.id, review);
    return;
  }
  activeSession.reviews.set(review.id, review);
}

/**
 * Take a review for execution: single-use. The review is consumed even when
 * the apply fails validation or installation, so a second submission can
 * never run twice.
 */
export function takeSetupReview(id: string): StoredReview | undefined {
  const review = (activeSession?.reviews ?? fallbackReviews).get(id);
  if (review === undefined || review.consumed) return undefined;
  review.consumed = true;
  return review;
}

export function peekSetupReview(id: string): StoredReview | undefined {
  return (activeSession?.reviews ?? fallbackReviews).get(id);
}

/** Refuse when there is no active local session, capability, loopback host, or same origin. */
export async function requireSetupAccess(
  capability: string | undefined,
  context: unknown,
): Promise<SetupSession> {
  const session = activeSession;
  if (session === undefined) throw new Error("setup is not active in this daemon");
  if (session.cancelled) throw new Error("this setup session was cancelled");
  if (typeof capability !== "string" || capability.length === 0) {
    throw new Error("setup capability is required");
  }
  const { timingSafeEqual } = await import("node:crypto");
  const left = Buffer.from(capability);
  const right = Buffer.from(session.capability);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    throw new Error("setup capability does not match this session");
  }
  const request = requestOf(context);
  if (request === undefined) {
    throw new Error("setup procedures require a local browser request");
  }
  const host = request.headers.get("host") ?? "";
  const hostUrl = (() => {
    try {
      return new URL(`http://${host}`);
    } catch {
      return undefined;
    }
  })();
  if (hostUrl === undefined || !isLoopbackHostname(hostUrl.hostname)) {
    throw new Error("setup is only available on loopback");
  }
  const origin = request.headers.get("origin");
  if (origin === null || origin === "") {
    throw new Error("setup requires a same-origin browser request");
  }
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new Error("setup requires a same-origin browser request");
  }
  if (
    !isLoopbackHostname(originUrl.hostname) ||
    originUrl.host !== hostUrl.host ||
    (originUrl.protocol !== "http:" && originUrl.protocol !== "https:")
  ) {
    throw new Error("setup requires a same-origin browser request");
  }
  return session;
}
