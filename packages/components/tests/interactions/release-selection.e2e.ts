import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { openComponent, runComponentSuite, step } from "../harness.ts";

const PORT = 5266;

test("release selection interactions e2e", () =>
  runComponentSuite(
    {
      port: PORT,
      route: "/#/components/details",
      ready: 'details[name="rollout"]',
    },
    async ({ page }) => {
      page.setDefaultTimeout(5000);
      await step("details: pointer opens a rollout entry", async () => {
        const entries = page.locator('details[name="rollout"]');
        await entries.first().waitFor({ state: "attached", timeout: 5000 });
        await entries.nth(0).locator("summary").click();
        assert.equal(await entries.nth(0).getAttribute("open"), "");
        assert.match(
          (await entries.nth(0).textContent()) ?? "",
          /12 of 12 checks passed/,
        );
      });

      await step("details: opening a second entry closes the first", async () => {
        const entries = page.locator('details[name="rollout"]');
        await entries.nth(1).locator("summary").click();
        assert.equal(await entries.nth(1).getAttribute("open"), "");
        assert.match(
          (await entries.nth(1).textContent()) ?? "",
          /Traffic returned in 90 seconds/,
        );
        assert.equal(await entries.nth(0).getAttribute("open"), null);
      });

      await step("details: keyboard toggles the open entry", async () => {
        const entries = page.locator('details[name="rollout"]');
        await entries.nth(1).locator("summary").focus();
        await page.keyboard.press("Enter");
        assert.equal(await entries.nth(1).getAttribute("open"), null);
        await page.keyboard.press("Space");
        assert.equal(await entries.nth(1).getAttribute("open"), "");
      });

      await step("menu: closed trigger advertises its menu", async () => {
        await openComponent(page, PORT, "menu", "menu-basic");
        const trigger = page.locator("menu-basic button").first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.match(
          (await page
            .locator("menu-basic [role='menuitem']")
            .first()
            .textContent()) ?? "",
          /New release/,
        );
      });

      await step("menu: clicking the trigger opens the panel", async () => {
        const trigger = page.locator("menu-basic button").first();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page
            .locator("menu-basic [role='menu']")
            .first()
            .getAttribute("data-state"),
          "open",
        );
      });

      await step("menu: keyboard opens and Escape dismisses the panel", async () => {
        const trigger = page.locator("menu-basic button").first();
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        await trigger.focus();
        await page.keyboard.press("ArrowDown");
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.match(
          (await page
            .locator("menu-basic [role='menuitem'][data-highlighted]")
            .first()
            .textContent()) ?? "",
          /New release/,
        );
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      });

      await step("select: closed trigger shows its placeholder", async () => {
        await openComponent(page, PORT, "select", "select-basic");
        const trigger = page.locator("select-basic [role='combobox']").first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await trigger.getAttribute("data-state"), "closed");
      });

      await step("select: clicking the trigger lists its fruits", async () => {
        const trigger = page.locator("select-basic [role='combobox']").first();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        const banana = page.locator("select-basic [role='option']", { hasText: "Banana" }).first();
        assert.match((await banana.textContent()) ?? "", /Banana/);
      });

      await step("select: arrows walk and Enter commits the value", async () => {
        const trigger = page.locator("select-basic [role='combobox']").first();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.match(
          (await page
            .locator("select-basic [data-part='value-text']")
            .first()
            .textContent()) ?? "",
          /Banana/,
        );
        assert.equal(
          await page.locator("select-basic select").first().inputValue(),
          "banana",
        );
      });

      await step("select: Escape closes without changing the value", async () => {
        const trigger = page.locator("select-basic [role='combobox']").first();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.match(
          (await page
            .locator("select-basic [data-part='value-text']")
            .first()
            .textContent()) ?? "",
          /Banana/,
        );
      });

      await step("select: a sibling instance stays closed", async () => {
        const trigger = page.locator("select-basic [role='combobox']").first();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page
            .locator("select-country [role='combobox']")
            .first()
            .getAttribute("aria-expanded"),
          "false",
        );
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      });

      await step("combobox: closed field advertises its popup", async () => {
        await openComponent(page, PORT, "combobox", "combobox-basic");
        const input = page
          .locator("combobox-basic input[role='combobox']")
          .first();
        await input.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await input.getAttribute("aria-expanded"), "false");
        assert.equal(await input.getAttribute("data-state"), "closed");
      });

      await step("combobox: clicking the input opens the listbox", async () => {
        const input = page
          .locator("combobox-basic input[role='combobox']")
          .first();
        await input.click();
        assert.equal(await input.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page
            .locator("combobox-basic [role='listbox']")
            .first()
            .getAttribute("data-state"),
          "open",
        );
        assert.equal(
          await page
            .locator("combobox-multiple input[role='combobox']")
            .first()
            .getAttribute("aria-expanded"),
          "false",
        );
      });

      await step("combobox: arrow walk and Enter commit the label", async () => {
        const input = page
          .locator("combobox-basic input[role='combobox']")
          .first();
        await input.focus();
        await page.keyboard.press("ArrowDown");
        const apricot = page.locator(
          "combobox-basic [role='option'][data-value='apricot']",
        );
        assert.equal(await apricot.getAttribute("data-highlighted"), "");
        await page.keyboard.press("Enter");
        assert.equal(await input.getAttribute("aria-expanded"), "false");
        assert.equal(await input.inputValue(), "Apricot");
      });

      await step("combobox: Escape closes a reopened field keeping its value", async () => {
        const input = page
          .locator("combobox-basic input[role='combobox']")
          .first();
        await input.click();
        assert.equal(await input.getAttribute("aria-expanded"), "true");
        await page.keyboard.press("Escape");
        assert.equal(await input.getAttribute("aria-expanded"), "false");
        assert.equal(await input.inputValue(), "Apricot");
      });
    },
  ));
