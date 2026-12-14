/**
 * Shared browser harness: one browser, one page per test. Playwright's
 * timers/sockets outlive calls, so Bun's sanitizers would misread them as leaks.
 */

import type { Browser } from "playwright-core";
import { launchBrowser, StudioPage } from "./studio.ts";

import { beforeAll, afterAll, test as bunTest } from "bun:test";

let browser: Browser | undefined;

async function ensureBrowser(): Promise<Browser> {
  if (browser === undefined || !browser.isConnected()) {
    if (browser !== undefined) await browser.close().catch(() => {});
    browser = await launchBrowser();
  }
  return browser;
}

beforeAll(async () => {
  await ensureBrowser();
});

afterAll(async () => {
  await browser?.close().catch(() => {});
  browser = undefined;
});


type StepCtx = { step: (label: string, run: () => Promise<void>) => Promise<void> };
const steps: StepCtx = { step: async (_label, run) => { await run(); } };

/** Browser-driving test; the timeout spans a whole sweep walk, not one navigation. */
export function test(
  name: string,
  fn: (t: StepCtx) => Promise<void>,
  timeoutMs = 120_000,
): void {
  // bun:test has no t.step; steps just run (labels don't nest contexts).
  bunTest(name, () => fn(steps), timeoutMs);
}

/** A test the suite names but does not run: the feature it covers is gone or broken. */
test.skip = (
  name: string,
  fn: (t: StepCtx) => Promise<void>,
): void => {
  bunTest.skip(name, () => fn(steps));
};

/** One page per test, closed after; `permissions` grants (e.g. clipboard) on the shared browser. */

export async function withPage<T>(
  fn: (page: StudioPage) => Promise<T>,
  options: { permissions?: readonly string[] } = {},
): Promise<T> {
  const launched = await ensureBrowser();
  const context = await launched.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const permissions = options.permissions ?? [];
  if (permissions.length > 0) await context.grantPermissions([...permissions]);
  const page = await context.newPage();
  try {
    return await fn(new StudioPage(page));
  } finally {
    await context.close();
  }
}

/** Two tabs: the watcher never navigates, so what it reads is the page it had. */
export async function withWatcher<T>(
  fn: (driver: StudioPage, watcher: StudioPage) => Promise<T>,
): Promise<T> {
  const launched = await ensureBrowser();
  const driver = await launched.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const watcher = await launched.newPage({
    viewport: { width: 1280, height: 800 },
  });
  try {
    return await fn(new StudioPage(driver), new StudioPage(watcher));
  } finally {
    await driver.close();
    await watcher.close();
  }
}
