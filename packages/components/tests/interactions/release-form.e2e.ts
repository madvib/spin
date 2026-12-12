import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { runComponentSuite, step } from "../harness.ts";

const PORT = 5267;

test("release dialog and tabs", () =>
  runComponentSuite({
    port: PORT,
    route: "/#/components/component-dialog",
    ready: "dialog-basic",
  }, async ({ page }) => {
    page.setDefaultTimeout(5000);
    const basic = page.locator("dialog-basic").first();
    const basicDialog = basic.locator("dialog");
    const basicTrigger = basic.locator("[data-part='trigger']");

    await step("dialog: the delete dialog starts closed beside its trigger", async () => {
      await basicDialog.waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await basicDialog.evaluate((el) => (el as HTMLDialogElement).open), false);
      assert.equal(await basicTrigger.isVisible(), true);
      assert.match(await basicTrigger.textContent() ?? "", /Delete address/);
    });

    await step("dialog: the trigger opens the delete dialog", async () => {
      await basicTrigger.click();
      await page.waitForFunction(() =>
        (document.querySelector("dialog-basic dialog") as HTMLDialogElement | null)?.open === true,
      );
      assert.equal(await basicDialog.evaluate((el) => (el as HTMLDialogElement).open), true);
      assert.match(await basicDialog.locator("[data-part='title']").textContent() ?? "", /Delete this address/);
      assert.match(await basicDialog.textContent() ?? "", /permanently removes/);
      assert.equal(await basicDialog.getByRole("button", { name: "Cancel", exact: true }).innerText(), "Cancel");
      assert.equal(await basicDialog.getByRole("button", { name: "Delete", exact: true }).innerText(), "Delete");
    });

    await step("dialog: focus moves inside the open dialog", async () => {
      await page.waitForFunction(() => {
        const dialog = document.querySelector("dialog-basic dialog");
        return dialog !== null && dialog.contains(document.activeElement);
      });
      assert.equal(
        await page.evaluate(() => {
          const dialog = document.querySelector("dialog-basic dialog");
          return dialog !== null && dialog.contains(document.activeElement);
        }),
        true,
      );
    });

    await step("dialog: Escape closes and focus returns to the trigger", async () => {
      await page.keyboard.press("Escape");
      await page.waitForFunction(() =>
        (document.querySelector("dialog-basic dialog") as HTMLDialogElement | null)?.open === false,
      );
      assert.equal(
        await basicDialog.evaluate((el) => (el as HTMLDialogElement).open),
        false,
      );
      await page.waitForFunction(() =>
        document.activeElement === document.querySelector("dialog-basic [data-part='trigger']"),
      );
      assert.equal(
        await page.evaluate(() =>
          document.activeElement === document.querySelector("dialog-basic [data-part='trigger']"),
        ),
        true,
      );
    });

    await step("dialog: a second dialog opens independently with its own content", async () => {
      const form = page.locator("dialog-with-form").first();
      const formDialog = form.locator("dialog");
      await form.locator("[data-part='trigger']").click();
      await page.waitForFunction(() =>
        (document.querySelector("dialog-with-form dialog") as HTMLDialogElement | null)?.open === true,
      );
      assert.equal(await formDialog.evaluate((el) => (el as HTMLDialogElement).open), true);
      assert.match(await formDialog.locator("[data-part='title']").textContent() ?? "", /Edit address/);
      assert.equal(await formDialog.locator("input").first().inputValue(), "214 Harbor Way");
      assert.equal(await basicDialog.evaluate((el) => (el as HTMLDialogElement).open), false);
      await formDialog.locator("button[aria-label='Close']").first().click();
      await page.waitForFunction(() =>
        (document.querySelector("dialog-with-form dialog") as HTMLDialogElement | null)?.open === false,
      );
      assert.equal(
        await formDialog.evaluate((el) => (el as HTMLDialogElement).open),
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
