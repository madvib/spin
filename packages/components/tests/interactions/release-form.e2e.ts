import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { runComponentSuite, step } from "../harness.ts";

const PORT = 5267;

test("release dialog and tabs", () =>
  runComponentSuite({
    port: PORT,
    route: "/#/components/dialog",
    ready: "dialog#confirm",
  }, async ({ page }) => {
    page.setDefaultTimeout(5000);
    await step("dialog: the confirm dialog starts closed beside its trigger", async () => {
      const dialog = page.locator("dialog#confirm");
      await dialog.waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await dialog.evaluate((el) => (el as HTMLDialogElement).open), false);
      assert.equal(await page.locator("button[data-open='confirm']").first().isVisible(), true);
    });

    await step("dialog: the trigger opens the confirm dialog", async () => {
      await page.locator("button[data-open='confirm']").first().click();
      await page.waitForFunction(() =>
        (document.querySelector("dialog#confirm") as HTMLDialogElement | null)?.open === true,
      );
      const dialog = page.locator("dialog#confirm");
      assert.equal(await dialog.evaluate((el) => (el as HTMLDialogElement).open), true);
      assert.match(await dialog.locator("h2").first().textContent() ?? "", /Roll back/);
      assert.match(await dialog.locator("footer").first().textContent() ?? "", /Cancel/);
      assert.match(await dialog.locator("footer").first().textContent() ?? "", /Roll back/);
    });

    await step("dialog: focus moves inside the open dialog", async () => {
      await page.waitForFunction(() => {
        const dialog = document.querySelector("dialog#confirm");
        return dialog !== null && dialog.contains(document.activeElement);
      });
      assert.equal(
        await page.evaluate(() => {
          const dialog = document.querySelector("dialog#confirm");
          return dialog !== null && dialog.contains(document.activeElement);
        }),
        true,
      );
    });

    await step("dialog: Escape closes and focus returns to the trigger", async () => {
      await page.keyboard.press("Escape");
      await page.waitForFunction(() =>
        (document.querySelector("dialog#confirm") as HTMLDialogElement | null)?.open === false,
      );
      assert.equal(
        await page.locator("dialog#confirm").evaluate((el) => (el as HTMLDialogElement).open),
        false,
      );
      await page.waitForFunction(() =>
        document.activeElement === document.querySelector("button[data-open='confirm']"),
      );
      assert.equal(
        await page.evaluate(() =>
          document.activeElement === document.querySelector("button[data-open='confirm']"),
        ),
        true,
      );
    });

    await step("dialog: a second dialog opens independently with its own content", async () => {
      await page.locator("button[data-open='info']").first().click();
      await page.waitForFunction(() =>
        (document.querySelector("dialog#info") as HTMLDialogElement | null)?.open === true,
      );
      const info = page.locator("dialog#info");
      assert.equal(await info.evaluate((el) => (el as HTMLDialogElement).open), true);
      assert.match(await info.locator("h2").first().textContent() ?? "", /About checkout-api/);
      assert.match(await info.textContent() ?? "", /Tomas Berg/);
      await info.locator("button[aria-label='Close']").first().click();
      await page.waitForFunction(() =>
        (document.querySelector("dialog#info") as HTMLDialogElement | null)?.open === false,
      );
      assert.equal(
        await page.locator("dialog#info").evaluate((el) => (el as HTMLDialogElement).open),
        false,
      );
    });

    await step("tabs: the first tab starts selected with its panel", async () => {
      await page.goto(`http://127.0.0.1:${PORT}/#/components/component-tabs`, { waitUntil: "load" });
      const tabs = page.locator("tabs-basic [role='tab']");
      await tabs.first().waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
      assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "false");
      assert.match(
        await page.locator("tabs-basic [role='tabpanel']").first().textContent() ?? "",
        /Fleet health/,
      );
    });

    await step("tabs: a pointer click swaps the selected panel", async () => {
      const tabs = page.locator("tabs-basic [role='tab']");
      await tabs.nth(1).click();
      assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "false");
      assert.match(
        await page.locator("tabs-basic [role='tabpanel']:not([hidden])").first().textContent() ?? "",
        /Deploy #4821/,
      );
    });

    await step("tabs: arrow keys walk selection and Home/End jump", async () => {
      const tabs = page.locator("tabs-basic [role='tab']");
      await tabs.nth(1).focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await tabs.nth(2).getAttribute("aria-selected"), "true");
      assert.match(
        await page.locator("tabs-basic [role='tabpanel']:not([hidden])").first().textContent() ?? "",
        /Workspace preferences/,
      );
      await page.keyboard.press("Home");
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
      await page.keyboard.press("End");
      assert.equal(await tabs.nth(2).getAttribute("aria-selected"), "true");
      assert.match(
        await page.locator("tabs-basic [role='tabpanel']:not([hidden])").first().textContent() ?? "",
        /Workspace preferences/,
      );
    });

    await step("tabs: a second instance keeps its own selection", async () => {
      const basic = page.locator("tabs-basic [role='tab']");
      assert.equal(await basic.nth(2).getAttribute("aria-selected"), "true");
      const pills = page.locator("tabs-pills [role='tab']");
      await pills.first().waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await pills.nth(0).getAttribute("aria-selected"), "true");
      await pills.nth(1).click();
      assert.equal(await pills.nth(1).getAttribute("aria-selected"), "true");
      assert.equal(await basic.nth(2).getAttribute("aria-selected"), "true");
      assert.match(
        await page.locator("tabs-basic [role='tabpanel']:not([hidden])").first().textContent() ?? "",
        /Workspace preferences/,
      );
    });
  }));
