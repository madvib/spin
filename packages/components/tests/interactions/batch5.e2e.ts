import { test } from "bun:test";
import { strict as assert } from "node:assert";
import type { Page } from "playwright-core";
import { delay, openComponent, runComponentSuite, step } from "../harness.ts";

/** One port per batch; batch5 owns 5265. */
const PORT = 5265;

/** A helper for host commands a machine example owns. */
interface ToastHost {
  create(item: {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly type: string;
    readonly duration: number;
    readonly priority: number;
    readonly action: string;
  }): void;
  dismiss(id: string): void;
}

async function waitForAttr(
  page: Page,
  selector: string,
  name: string,
  value: string,
): Promise<void> {
  await page.waitForFunction(
    ({ selector, name, value }: {
      selector: string;
      name: string;
      value: string;
    }) => document.querySelector(selector)?.getAttribute(name) === value,
    { selector, name, value },
    { timeout: 5000 },
  );
}

async function waitForNthAttr(
  page: Page,
  selector: string,
  index: number,
  name: string,
  value: string,
): Promise<void> {
  await page.waitForFunction(
    ({ selector, index, name, value }: {
      selector: string;
      index: number;
      name: string;
      value: string;
    }) =>
      document.querySelectorAll(selector)[index]?.getAttribute(name) === value,
    { selector, index, name, value },
    { timeout: 5000 },
  );
}

async function waitForCount(
  page: Page,
  selector: string,
  count: number,
): Promise<void> {
  await page.waitForFunction(
    ({ selector, count }: { selector: string; count: number }) =>
      document.querySelectorAll(selector).length === count,
    { selector, count },
    { timeout: 5000 },
  );
}

/** Native popover state: the platform owns open/closed for these two. */
async function waitForPopoverState(
  page: Page,
  selector: string,
  open: boolean,
): Promise<void> {
  await page.waitForFunction(
    ({ selector, open }: { selector: string; open: boolean }) => {
      const el = document.querySelector(selector);
      return el !== null &&
        el.matches(open ? ":popover-open" : ":not(:popover-open)");
    },
    { selector, open },
    { timeout: 5000 },
  );
}

test("component interactions: batch5", () =>
  runComponentSuite({
    port: PORT,
    route: "/#/components/component-async-list",
    ready: "async-list-basic",
    app: "apps/reference",
  }, async ({ page }) => {
    // ------------------------------------------------------------- async-list
    await step("async-list: the seeded list and its controls render", async () => {
      const host = page.locator("async-list-basic");
      const rows = host.locator("[role='listitem']");
      await rows.first().waitFor({ state: "attached" });
      assert.deepEqual(
        await rows.evaluateAll((els) =>
          els.map((el) => el.getAttribute("data-value"))
        ),
        ["ada", "grace", "margaret"],
      );
      assert.equal(
        await host.locator("[data-part='filter']").getAttribute("placeholder"),
        "Filter",
      );
      assert.equal(
        await host.locator("[role='progressbar']").getAttribute("data-state"),
        "idle",
      );
    });

    await step("async-list: filtering reloads, clearing restores", async () => {
      const host = page.locator("async-list-basic");
      await host.locator("[data-part='filter']").fill("Grace");
      await waitForCount(page, "async-list-basic [role='listitem']", 1);
      assert.deepEqual(
        await host.locator("[role='listitem']").evaluateAll((els) =>
          els.map((el) => el.getAttribute("data-value"))
        ),
        ["grace"],
      );

      await host.locator("[aria-label='Clear filter']").click();
      await waitForCount(page, "async-list-basic [role='listitem']", 3);
      assert.deepEqual(
        await host.locator("[role='listitem']").evaluateAll((els) =>
          els.map((el) => el.getAttribute("data-value"))
        ),
        ["ada", "grace", "margaret"],
      );
    });

    await step("async-list: reload shows loading, load-more is exhausted", async () => {
      const host = page.locator("async-list-basic");
      // The basic recipe's load returns no cursor, so Load more is hidden.
      assert.equal(
        await host.locator("[data-part='load-more']").getAttribute("hidden"),
        "",
      );
      await host.getByRole("button", { name: "Reload" }).click();
      await waitForAttr(page, "async-list-basic [role='list']", "data-state", "loading");
      assert.equal(
        await host.locator("[role='progressbar']").getAttribute("aria-busy"),
        "true",
      );
      await waitForAttr(page, "async-list-basic [role='list']", "data-state", "idle");
      assert.equal(await host.locator("[role='listitem']").count(), 3);
    });

    // -------------------------------------------------------- floating-panel
    await openComponent(page, PORT, "floating-panel", "floating-panel-basic");

    await step("floating-panel: starts open at its seeded geometry", async () => {
      const host = page.locator("floating-panel-basic");
      const positioner = host.locator("[data-part='positioner']");
      assert.equal(await positioner.getAttribute("role"), "dialog");
      assert.equal(await positioner.getAttribute("data-state"), "open");
      assert.equal(await positioner.getAttribute("data-stage"), "restored");
      const content = host.locator("[data-part='content']");
      assert.equal(
        await content.evaluate((el) => (el as HTMLElement).style.width),
        "340px",
      );
      assert.equal(
        await content.evaluate((el) => (el as HTMLElement).style.height),
        "300px",
      );
    });

    await step("floating-panel: dragging the header moves the box", async () => {
      const host = page.locator("floating-panel-basic");
      const header = host.locator("[data-part='drag']");
      const box = await header.boundingBox();
      assert.ok(box, "the drag header has a box");
      await page.mouse.move(box.x + 60, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + 120, box.y + box.height / 2 + 40, {
        steps: 5,
      });
      await page.mouse.up();

      const content = host.locator("[data-part='content']");
      assert.equal(
        await content.evaluate((el) => (el as HTMLElement).style.left),
        "60px",
      );
      assert.equal(
        await content.evaluate((el) => (el as HTMLElement).style.top),
        "40px",
      );
    });

    await step("floating-panel: stage triggers maximize, minimize, restore", async () => {
      const host = page.locator("floating-panel-basic");
      const positioner = host.locator("[data-part='positioner']");
      const stage = (name: string) =>
        host.locator(`[data-part='stage'][data-stage='${name}']`);

      await stage("maximized").click();
      assert.equal(await positioner.getAttribute("data-stage"), "maximized");
      await stage("default").click();
      assert.equal(await positioner.getAttribute("data-stage"), "restored");
      await stage("minimized").click();
      assert.equal(await positioner.getAttribute("data-stage"), "minimized");
      await stage("default").click();
      assert.equal(await positioner.getAttribute("data-stage"), "restored");
    });

    await step("floating-panel: close hides it and the trigger reopens it", async () => {
      const host = page.locator("floating-panel-basic");
      await host.locator("[data-part='close']").click();
      assert.equal(
        await host.locator("[data-part='positioner']").getAttribute("data-state"),
        "closed",
      );
      const trigger = host.locator("[data-part='trigger']");
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      assert.equal(await trigger.isVisible(), true);
      await trigger.click();
      assert.equal(
        await host.locator("[data-part='positioner']").getAttribute("data-state"),
        "open",
      );
    });

    // ------------------------------------------------------------ hover-card
    await openComponent(page, PORT, "hover-card", "hover-card-basic");

    await step("hover-card: starts as a closed native dialog", async () => {
      const host = page.locator("hover-card-basic");
      const panel = host.locator("[data-part='content']");
      assert.equal(await panel.getAttribute("role"), "dialog");
      assert.equal(
        await panel.evaluate((el) => el.matches(":not(:popover-open)")),
        true,
      );
      assert.equal(
        await host.locator("[data-part='trigger']").getAttribute("aria-haspopup"),
        "dialog",
      );
    });

    await step("hover-card: resting on the trigger opens after the delay", async () => {
      const host = page.locator("hover-card-basic");
      await host.locator("[data-part='trigger']").hover();
      await waitForPopoverState(page, "hover-card-basic [data-part='content']", true);
      assert.equal(
        await host.locator("[data-part='content']").isVisible(),
        true,
      );
    });

    await step("hover-card: entering the panel holds it, leaving closes it", async () => {
      const host = page.locator("hover-card-basic");
      const panel = host.locator("[data-part='content']");
      await panel.hover();
      await delay(400);
      assert.equal(
        await panel.evaluate((el) => el.matches(":popover-open")),
        true,
      );
      await page.mouse.move(5, 5);
      await waitForPopoverState(page, "hover-card-basic [data-part='content']", false);
    });

    // ------------------------------------------------------- navigation-menu
    await openComponent(page, PORT, "navigation-menu", "navigation-menu-basic");

    await step("navigation-menu: menubar starts with closed panels", async () => {
      const host = page.locator("navigation-menu-basic");
      assert.equal(await host.locator("[data-part='item']").count(), 3);
      assert.equal(await host.locator("[role='menubar']").count(), 1);
      assert.equal(
        await host.locator("[role='menu']").first().getAttribute("hidden"),
        "",
      );
      assert.equal(
        await host.locator("[data-part='link']").first().getAttribute("href"),
        "#deployments",
      );
    });

    await step("navigation-menu: dwell opens, hovering another item swaps", async () => {
      const host = page.locator("navigation-menu-basic");
      const items = host.locator("[data-part='item']");
      await items.nth(0).hover();
      await waitForNthAttr(page, "navigation-menu-basic [data-part='item']", 0, "aria-expanded", "true");
      assert.equal(
        await host.locator("[role='menu']").first().isVisible(),
        true,
      );
      assert.equal(
        await host.locator("[data-part='link']").first().getAttribute("aria-current"),
        "page",
      );

      await items.nth(1).hover();
      await waitForNthAttr(page, "navigation-menu-basic [data-part='item']", 1, "aria-expanded", "true");
      assert.equal(
        await host.locator("[role='menu']").nth(1).isVisible(),
        true,
      );
      assert.equal(
        await host.locator("[role='menu']").first().getAttribute("hidden"),
        "",
      );
      assert.equal(
        await host.locator("[data-part='link']").nth(1).getAttribute("aria-current"),
        "page",
      );
    });

    await step("navigation-menu: arrows open, Escape and click toggle", async () => {
      const host = page.locator("navigation-menu-basic");
      await page.mouse.move(5, 5);
      await waitForNthAttr(page, "navigation-menu-basic [data-part='item']", 1, "aria-expanded", "false");

      await host.locator("[data-part='link']").first().focus();
      await page.keyboard.press("ArrowRight");
      await waitForNthAttr(page, "navigation-menu-basic [data-part='item']", 1, "aria-expanded", "true");
      assert.equal(
        await host.locator("[role='menu']").nth(1).isVisible(),
        true,
      );

      await page.keyboard.press("Escape");
      await waitForNthAttr(page, "navigation-menu-basic [data-part='item']", 1, "aria-expanded", "false");

      await host.locator("[data-part='item']").nth(1).dispatchEvent("click");
      await waitForNthAttr(page, "navigation-menu-basic [data-part='item']", 1, "aria-expanded", "true");
    });

    // --------------------------------------------------------------- popover
    await openComponent(page, PORT, "popover", "popover-basic");

    await step("popover: starts as a closed native dialog", async () => {
      const host = page.locator("popover-basic");
      const panel = host.locator("[data-part='content']");
      assert.equal(await panel.getAttribute("role"), "dialog");
      assert.equal(
        await panel.evaluate((el) => el.matches(":not(:popover-open)")),
        true,
      );
      assert.equal(
        await host.locator("[data-part='trigger']").getAttribute("popovertarget"),
        await panel.evaluate((el) => el.id),
      );
    });

    await step("popover: the trigger opens the panel", async () => {
      const host = page.locator("popover-basic");
      await host.locator("[data-part='trigger']").click();
      await waitForPopoverState(page, "popover-basic [data-part='content']", true);
      assert.equal(
        await host.locator("[data-part='content']").isVisible(),
        true,
      );
    });

    await step("popover: Escape closes the panel", async () => {
      await page.keyboard.press("Escape");
      await waitForPopoverState(page, "popover-basic [data-part='content']", false);
    });

    // ----------------------------------------------------------------- timer
    await openComponent(page, PORT, "timer", "timer-basic");

    await step("timer: idle aria contract and action visibility", async () => {
      const host = page.locator("timer-basic");
      assert.equal(
        await host.locator("[data-part='root']").getAttribute("data-state"),
        "idle",
      );
      const area = host.locator("[data-part='area']");
      assert.equal(await area.getAttribute("role"), "timer");
      assert.equal(await area.getAttribute("aria-label"), "0 days 00:00:00");
      assert.equal(
        await host.locator("[data-action='start']").isVisible(),
        true,
      );
      assert.equal(
        await host.locator("[data-action='pause']").getAttribute("hidden"),
        "",
      );
    });

    await step("timer: start runs and advances the seconds", async () => {
      const host = page.locator("timer-basic");
      await host.locator("[data-action='start']").click();
      await waitForAttr(page, "timer-basic [data-part='root']", "data-state", "running");
      assert.equal(
        await host.locator("[data-action='start']").getAttribute("hidden"),
        "",
      );
      assert.equal(await host.locator("[data-action='pause']").isVisible(), true);
      await page.waitForFunction(() => {
        const el = document.querySelector(
          "timer-basic [data-part='item'][data-type='seconds']",
        );
        return Number(el?.getAttribute("data-value") ?? "0") >= 1;
      }, undefined, { timeout: 5000 });
    });

    await step("timer: pause holds the clock", async () => {
      const host = page.locator("timer-basic");
      await host.locator("[data-action='pause']").click();
      assert.equal(
        await host.locator("[data-part='root']").getAttribute("data-state"),
        "paused",
      );
      assert.equal(await host.locator("[data-action='resume']").isVisible(), true);
      const seconds = host.locator("[data-part='item'][data-type='seconds']");
      const held = await seconds.getAttribute("data-value");
      await delay(1200);
      assert.equal(await seconds.getAttribute("data-value"), held);
    });

    await step("timer: reset returns to the idle read-out", async () => {
      const host = page.locator("timer-basic");
      await host.locator("[data-action='reset']").click();
      assert.equal(
        await host.locator("[data-part='root']").getAttribute("data-state"),
        "idle",
      );
      assert.equal(
        await host.locator("[data-part='area']").getAttribute("aria-label"),
        "0 days 00:00:00",
      );
      assert.equal(
        await host.locator("[data-action='reset']").getAttribute("hidden"),
        "",
      );
      assert.equal(await host.locator("[data-action='start']").isVisible(), true);
    });

    // ----------------------------------------------------------------- toast
    await openComponent(page, PORT, "toast", "toast-basic");

    await step("toast: the region starts empty and bottom-aligned", async () => {
      const group = page.locator("toast-basic [data-part='group']");
      assert.equal(await group.getAttribute("role"), "region");
      assert.equal(await group.getAttribute("data-placement"), "bottom");
      assert.equal(await group.getAttribute("data-side"), "bottom");
      assert.equal(await group.getAttribute("data-empty"), "");
      assert.equal(await group.getAttribute("data-stack"), "");
    });

    await step("toast: firing creates a visible status toast", async () => {
      const host = page.locator("toast-basic");
      await host.locator("[data-fire]").click();
      await waitForCount(page, "toast-basic [role='status']", 1);
      const row = host.locator("[role='status']").first();
      assert.equal(await row.getAttribute("data-state"), "open");
      assert.equal(await row.getAttribute("data-first"), "");
      assert.equal((await row.textContent())?.includes("Saved"), true);
    });

    await step("toast: a second toast joins the front of the queue", async () => {
      const host = page.locator("toast-basic");
      await host.evaluate((el) => {
        (el as unknown as ToastHost).create({
          id: "batch5-queued",
          title: "Queued",
          description: "Second in the queue.",
          type: "info",
          duration: 8000,
          priority: 0,
          action: "",
        });
      });
      await waitForCount(page, "toast-basic [role='status']", 2);
      const rows = host.locator("[role='status']");
      assert.equal(await rows.nth(0).getAttribute("data-first"), "");
      assert.equal(await rows.nth(1).getAttribute("data-sibling"), "");
      assert.equal((await rows.nth(0).textContent())?.includes("Queued"), true);
      assert.equal((await rows.nth(1).textContent())?.includes("Saved"), true);
    });

    await step("toast: dismissing the front exposes the remaining toast", async () => {
      const host = page.locator("toast-basic");
      const rows = host.locator("[role='status']");
      await rows.first().waitFor({ state: "visible" });
      // The row's id is namespaced (`toast:<bridge>:toast:<entry id>`); the
      // host command takes the trailing entry id. Dismissing through the
      // command avoids chasing a close button inside an animated stack row.
      const frontId = await rows.first().evaluate(
        (el) => el.id.split(":toast:")[1] ?? "",
      );
      assert.ok(frontId.length > 0, "the front toast has an entry id");
      await host.evaluate((el, id) => {
        (el as unknown as ToastHost).dismiss(id);
      }, frontId);
      await waitForCount(page, "toast-basic [role='status']", 1);
      const row = rows.first();
      assert.equal(await row.getAttribute("data-first"), "");
      assert.equal((await row.textContent())?.includes("Saved"), true);

      const lastId = await row.evaluate((el) => el.id.split(":toast:")[1] ?? "");
      assert.ok(lastId.length > 0, "the remaining toast has an entry id");
      await host.evaluate((el, id) => {
        (el as unknown as ToastHost).dismiss(id);
      }, lastId);
      await waitForAttr(page, "toast-basic [data-part='group']", "data-empty", "");
    });

    // ------------------------------------------------------------- tree-view
    await openComponent(page, PORT, "tree-view", "tree-view-basic");

    await step("tree-view: seeded branches and rows are visible", async () => {
      const host = page.locator("tree-view-basic");
      const rows = host.locator("[role='treeitem']");
      await rows.first().waitFor({ state: "attached" });
      assert.equal(await rows.count(), 7);
      assert.equal(await rows.nth(0).getAttribute("aria-level"), "1");
      assert.equal(await rows.nth(0).getAttribute("aria-expanded"), "true");
      assert.equal((await rows.nth(6).textContent())?.trim(), "README.md");
    });

    await step("tree-view: pointer collapses and re-expands a branch", async () => {
      const host = page.locator("tree-view-basic");
      const rows = host.locator("[role='treeitem']");
      const packages = rows.nth(0).locator("button");
      await packages.click();
      await waitForCount(page, "tree-view-basic [role='treeitem']", 3);
      assert.equal(await rows.nth(0).getAttribute("aria-expanded"), "false");

      await packages.click();
      await waitForCount(page, "tree-view-basic [role='treeitem']", 7);
      assert.equal(await rows.nth(0).getAttribute("aria-expanded"), "true");
    });

    await step("tree-view: clicking a leaf selects it", async () => {
      const host = page.locator("tree-view-basic");
      const combobox = host.locator("[role='treeitem']").nth(2);
      assert.equal((await combobox.textContent())?.trim(), "combobox");
      await combobox.locator("button").click();
      assert.equal(await combobox.getAttribute("aria-selected"), "true");
      assert.equal(await combobox.getAttribute("data-selected"), "");
    });

    await step("tree-view: arrows move focus and Enter selects", async () => {
      const host = page.locator("tree-view-basic");
      const rows = host.locator("[role='treeitem']");
      await rows.nth(2).locator("button").focus();
      await page.keyboard.press("ArrowDown");
      assert.equal(await rows.nth(3).getAttribute("data-focus"), "");
      await page.keyboard.press("Enter");
      assert.equal(await rows.nth(3).getAttribute("aria-selected"), "true");
      assert.equal((await rows.nth(3).textContent())?.trim(), "select");
    });
  }));
