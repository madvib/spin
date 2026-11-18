import { test } from "bun:test";
import { strict as assert } from "node:assert";
import type { Page } from "playwright-core";
import { openComponent, runComponentSuite, step } from "../harness.ts";

const PORT = 5263;

/** A real clipboard event on the focused element: the paste handler reads
 * clipboardData, so this exercises the same DOM path a user's paste does. */
async function pasteInto(
  page: Page,
  selector: string,
  text: string,
): Promise<void> {
  await page.evaluate(({ selector, text }) => {
    const target = document.querySelector(selector);
    if (!(target instanceof HTMLElement)) {
      throw new Error(`paste target missing: ${selector}`);
    }
    const data = new DataTransfer();
    data.setData("text/plain", text);
    target.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      }),
    );
  }, { selector, text });
}

test("batch 3 component interactions e2e", () =>
  runComponentSuite({
    port: PORT,
    route: "/#/components/component-date-input",
    ready: "date-input-basic",
  }, async ({ page }) => {
    await step("date-input: segments begin as placeholders in field order", async () => {
      const root = page.locator("date-input-basic").first();
      const segments = root.locator("[data-part='segment'][role='spinbutton']");
      assert.equal(await segments.count(), 3);
      const fields = [
        ["Month", "mm"],
        ["Day", "dd"],
        ["Year", "yyyy"],
      ] as const;
      for (const [label, placeholder] of fields) {
        const segment = root.locator(
          `[data-part='segment'][aria-label='${label}']`,
        );
        assert.equal(await segment.getAttribute("aria-valuetext"), placeholder);
        assert.equal(await segment.getAttribute("data-state"), "placeholder");
      }
      assert.equal(await root.locator("input[type='hidden']").inputValue(), "");
    });

    await step("date-input: typing digits fills segments and auto-advances", async () => {
      const root = page.locator("date-input-basic").first();
      const month = root.locator("[data-part='segment'][aria-label='Month']");
      const day = root.locator("[data-part='segment'][aria-label='Day']");
      const year = root.locator("[data-part='segment'][aria-label='Year']");

      await month.focus();
      await page.keyboard.type("12", { delay: 60 });
      assert.equal(await month.getAttribute("aria-valuetext"), "12");
      assert.equal(await day.getAttribute("data-state"), "active");

      await page.keyboard.type("25", { delay: 60 });
      assert.equal(await day.getAttribute("aria-valuetext"), "25");
      assert.equal(await year.getAttribute("data-state"), "active");

      await page.keyboard.type("2026", { delay: 60 });
      assert.equal(await year.getAttribute("aria-valuetext"), "2026");
      assert.equal(
        await root.locator("input[type='hidden']").inputValue(),
        "2026-12-25",
      );
    });

    await step("date-input: arrows cycle a segment through its bounds", async () => {
      const root = page.locator("date-input-basic").first();
      const month = root.locator("[data-part='segment'][aria-label='Month']");
      const hidden = root.locator("input[type='hidden']");
      await month.focus();

      await page.keyboard.press("ArrowUp");
      assert.equal(await month.getAttribute("aria-valuetext"), "01");
      assert.equal(await hidden.inputValue(), "2026-01-25");

      await page.keyboard.press("ArrowDown");
      assert.equal(await month.getAttribute("aria-valuetext"), "12");
      assert.equal(await hidden.inputValue(), "2026-12-25");
    });

    await step("date-input: a pasted date fills every segment", async () => {
      const root = page.locator("date-input-basic").first();
      await root
        .locator("[data-part='segment'][aria-label='Month']")
        .focus();
      await pasteInto(page, "date-input-basic [data-part='segment'][aria-label='Month']", "2024-02-29");

      assert.equal(
        await root.locator("input[type='hidden']").inputValue(),
        "2024-02-29",
      );
      assert.equal(
        await root
          .locator("[data-part='segment'][aria-label='Day']")
          .getAttribute("aria-valuetext"),
        "29",
      );
      assert.equal(
        await root
          .locator("[data-part='segment'][aria-label='Year']")
          .getAttribute("aria-valuetext"),
        "2024",
      );
    });

    await openComponent(page, PORT, "date-picker", "date-picker-basic");

    await step("date-picker: the trigger reports its seeded day and closed panel", async () => {
      const root = page.locator("date-picker-basic").first();
      const trigger = root.locator("[data-part='trigger']");
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      assert.equal(
        await root.locator("[data-part='content']").getAttribute("data-state"),
        "closed",
      );
      assert.match(await trigger.textContent() ?? "", /May 15, 2026/);
      assert.equal(
        await root
          .locator("[data-part='cell'][data-value='2026-05-15']")
          .getAttribute("data-selected"),
        "",
      );
      assert.equal(
        await root.locator("[data-part='grid']").getAttribute("data-view"),
        "day",
      );
    });

    await step("date-picker: the trigger opens the day grid", async () => {
      const root = page.locator("date-picker-basic").first();
      await root.locator("[data-part='trigger']").click();
      assert.equal(
        await root.locator("[data-part='trigger']").getAttribute("aria-expanded"),
        "true",
      );
      assert.equal(
        await root.locator("[data-part='content']").getAttribute("data-state"),
        "open",
      );
      assert.match(
        await root.locator("[data-part='view']").textContent() ?? "",
        /May 2026/,
      );
    });

    await step("date-picker: the view control climbs day to month to year", async () => {
      const root = page.locator("date-picker-basic").first();
      const view = root.locator("[data-part='view']");
      await view.click();
      assert.equal(await view.getAttribute("data-view"), "month");
      assert.equal(
        await root.locator("[data-part='grid']").getAttribute("data-view"),
        "month",
      );
      assert.equal(
        await root.locator("[data-part='cell'][data-view='month']").first().getAttribute("data-view"),
        "month",
      );

      await view.click();
      assert.equal(await view.getAttribute("data-view"), "year");
      assert.equal(
        await root.locator("[data-part='cell'][data-view='year']").first().getAttribute("data-view"),
        "year",
      );

      await view.click();
      assert.equal(await view.getAttribute("data-view"), "day");
      assert.equal(
        await root.locator("[data-part='grid']").getAttribute("data-view"),
        "day",
      );
    });

    await step("date-picker: arrow keys move the focused day and Enter selects it", async () => {
      const root = page.locator("date-picker-basic").first();
      await root.locator("[data-part='cell'][data-value='2026-05-15']").focus();
      await page.keyboard.press("ArrowRight");
      const next = root.locator("[data-part='cell'][data-value='2026-05-16']");
      assert.equal(await next.getAttribute("tabindex"), "0");

      await page.keyboard.press("Enter");
      assert.equal(
        await root.locator("[data-part='trigger']").getAttribute("aria-expanded"),
        "false",
      );
      assert.match(
        await root.locator("[data-part='trigger']").textContent() ?? "",
        /May 16, 2026/,
      );
      assert.equal(await next.getAttribute("data-selected"), "");
    });

    await openComponent(page, PORT, "editable", "editable-basic");

    await step("editable: the preview carries the seeded value", async () => {
      const root = page.locator("editable-basic").first();
      const preview = root.locator("[data-part='preview']");
      assert.equal((await preview.textContent())?.trim(), "Ada Lovelace");
      assert.equal(await preview.getAttribute("data-state"), "preview");
      assert.equal(
        await root.locator("[data-part='edit']").getAttribute("data-state"),
        "preview",
      );
    });

    await step("editable: the edit trigger reveals a populated input", async () => {
      const root = page.locator("editable-basic").first();
      await root.locator("[data-part='edit']").click();
      const input = root.locator("[data-part='input']");
      assert.equal(await input.getAttribute("data-state"), "edit");
      assert.equal(await input.inputValue(), "Ada Lovelace");
      assert.equal(
        await root.locator("[data-part='submit']").getAttribute("data-state"),
        "edit",
      );
    });

    await step("editable: Enter commits a typed value to the preview", async () => {
      const root = page.locator("editable-basic").first();
      const input = root.locator("[data-part='input']");
      await input.fill("Grace Hopper");
      await input.press("Enter");
      assert.equal(
        (await root.locator("[data-part='preview']").textContent())?.trim(),
        "Grace Hopper",
      );
      assert.equal(
        await root.locator("[data-part='preview']").getAttribute("data-state"),
        "preview",
      );
    });

    await step("editable: Escape restores the last committed value", async () => {
      const root = page.locator("editable-basic").first();
      await root.locator("[data-part='edit']").click();
      const input = root.locator("[data-part='input']");
      await input.fill("Rejected edit");
      await input.press("Escape");
      assert.equal(
        (await root.locator("[data-part='preview']").textContent())?.trim(),
        "Grace Hopper",
      );
      assert.equal(
        await root.locator("[data-part='edit']").getAttribute("data-state"),
        "preview",
      );
    });

    await openComponent(page, PORT, "number-input", "number-input-basic");

    await step("number-input: the field advertises its seeded value and bounds", async () => {
      const root = page.locator("number-input-basic").first();
      const input = root.locator("[data-part='input']");
      assert.equal(await input.inputValue(), "3");
      assert.equal(await input.getAttribute("role"), "spinbutton");
      assert.equal(await input.getAttribute("aria-valuenow"), "3");
      assert.equal(await input.getAttribute("aria-valuemin"), "0");
      assert.equal(await input.getAttribute("aria-valuemax"), "10");
      assert.equal((await root.locator("[data-part='valueText']").textContent())?.trim(), "3");
    });

    await step("number-input: arrows step while Home and End jump to bounds", async () => {
      const root = page.locator("number-input-basic").first();
      const input = root.locator("[data-part='input']");
      await input.focus();

      await page.keyboard.press("ArrowUp");
      assert.equal(await input.inputValue(), "4");
      assert.equal(await input.getAttribute("aria-valuenow"), "4");

      await page.keyboard.press("ArrowDown");
      assert.equal(await input.inputValue(), "3");

      await page.keyboard.press("Home");
      assert.equal(await input.inputValue(), "0");

      await page.keyboard.press("End");
      assert.equal(await input.inputValue(), "10");
      assert.equal(await input.getAttribute("aria-valuenow"), "10");
    });

    await step("number-input: the decrement trigger steps within bounds", async () => {
      const root = page.locator("number-input-basic").first();
      await root.locator("[data-part='decrement']").click();
      assert.equal(await root.locator("[data-part='input']").inputValue(), "9");
      assert.equal(
        await root.locator("[data-part='input']").getAttribute("aria-valuenow"),
        "9",
      );
    });

    await step("number-input: a scrubber drag shows its cursor and steps the value", async () => {
      const root = page.locator("number-input-basic").first();
      const scrubber = root.locator("[data-part='scrubber']");
      await root.locator("[data-part='input']").focus();
      await page.keyboard.press("Home");
      assert.equal(await root.locator("[data-part='input']").inputValue(), "0");

      const box = await scrubber.boundingBox();
      assert.ok(box, "the scrubber has a measurable box");
      const x = box.x + box.width / 3;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      assert.equal(await root.locator("[data-part='cursor']").isVisible(), true);

      await page.mouse.move(x + 30, y);
      assert.equal(await root.locator("[data-part='input']").inputValue(), "1");
      await page.mouse.move(x + 60, y);
      assert.equal(await root.locator("[data-part='input']").inputValue(), "2");
      await page.mouse.up();
    });

    await openComponent(page, PORT, "pin-input", "pin-input-basic");

    await step("pin-input: four empty cells await a code", async () => {
      const root = page.locator("pin-input-basic").first();
      const cells = root.locator("[data-part='input']");
      assert.equal(await cells.count(), 4);
      for (const index of [0, 1, 2, 3]) {
        const cell = root.locator(`[data-part='input'][data-index='${index}']`);
        assert.equal(await cell.getAttribute("placeholder"), "○");
        assert.equal(await cell.inputValue(), "");
      }
      assert.equal(await root.locator("[data-part='hidden']").inputValue(), "");
    });

    await step("pin-input: typing distributes digits and marks the code complete", async () => {
      const root = page.locator("pin-input-basic").first();
      await root.locator("[data-part='input'][data-index='0']").focus();
      await page.keyboard.type("1234", { delay: 80 });
      assert.equal(await root.locator("[data-part='hidden']").inputValue(), "1234");
      assert.equal(await root.locator("[data-part='root']").getAttribute("data-complete"), "");
      assert.equal(
        await root.locator("[data-part='input'][data-index='3']").inputValue(),
        "4",
      );
    });

    await step("pin-input: Backspace clears a cell and retyping completes again", async () => {
      const root = page.locator("pin-input-basic").first();
      await root.locator("[data-part='input'][data-index='3']").focus();
      await page.keyboard.press("Backspace");
      assert.equal(await root.locator("[data-part='hidden']").inputValue(), "123");

      await page.keyboard.press("ArrowRight");
      await page.keyboard.type("4");
      assert.equal(await root.locator("[data-part='hidden']").inputValue(), "1234");
      assert.equal(await root.locator("[data-part='root']").getAttribute("data-complete"), "");
    });

    await step("pin-input: pasting a code distributes it across all cells", async () => {
      const root = page.locator("pin-input-basic").first();
      await root.locator("[data-part='input'][data-index='0']").focus();
      await pasteInto(page, "pin-input-basic [data-part='input'][data-index='0']", "9876");

      assert.equal(await root.locator("[data-part='hidden']").inputValue(), "9876");
      assert.equal(
        await root.locator("[data-part='input'][data-index='0']").inputValue(),
        "9",
      );
      assert.equal(
        await root.locator("[data-part='input'][data-index='3']").inputValue(),
        "6",
      );
    });

    await openComponent(page, PORT, "tags-input", "tags-input-basic");

    await step("tags-input: seeded tags render in the control and hidden field", async () => {
      const root = page.locator("tags-input-basic").first();
      const items = root.locator("[data-part='item']");
      assert.equal(await items.count(), 3);
      assert.equal(
        await root.locator("[data-part='item'][data-value='TypeScript'] [data-part='text']").textContent(),
        "TypeScript",
      );
      assert.equal(
        await root.locator("[data-part='hidden-input']").inputValue(),
        "TypeScript, React, CSS",
      );
      assert.equal(await root.locator("[data-part='live-region']").getAttribute("role"), "status");
    });

    await step("tags-input: Enter adds a typed tag and announces it", async () => {
      const root = page.locator("tags-input-basic").first();
      const input = root.locator("[data-part='input']");
      await input.focus();
      await input.fill("Go");
      await page.keyboard.press("Enter");

      assert.equal(await root.locator("[data-part='item']").count(), 4);
      assert.equal(
        await root.locator("[data-part='item'][data-value='Go'] [data-part='text']").textContent(),
        "Go",
      );
      assert.equal(
        await root.locator("[data-part='hidden-input']").inputValue(),
        "TypeScript, React, CSS, Go",
      );
      assert.equal(
        (await root.locator("[data-part='live-region']").textContent())?.trim(),
        "Added tag Go",
      );
    });

    await step("tags-input: Backspace highlights then removes the last tag", async () => {
      const root = page.locator("tags-input-basic").first();
      await root.locator("[data-part='input']").focus();
      await page.keyboard.press("Backspace");
      const go = root.locator("[data-part='item'][data-value='Go']");
      assert.equal(await go.getAttribute("data-highlighted"), "");

      await page.keyboard.press("Backspace");
      assert.equal(await root.locator("[data-part='item']").count(), 3);
      assert.equal(
        await root.locator("[data-part='hidden-input']").inputValue(),
        "TypeScript, React, CSS",
      );
    });

    await step("tags-input: a tag's delete button removes it", async () => {
      const root = page.locator("tags-input-basic").first();
      await root
        .locator("[data-part='item'][data-value='CSS'] [data-part='delete-btn']")
        .click();
      assert.equal(await root.locator("[data-part='item']").count(), 2);
      assert.equal(
        await root.locator("[data-part='hidden-input']").inputValue(),
        "TypeScript, React",
      );
    });

    await openComponent(page, PORT, "toc", "toc-basic");

    await step("toc: the initial link is current and nested links are marked", async () => {
      const root = page.locator("toc-basic").first();
      const links = root.locator("[data-part='link']");
      assert.equal(await links.count(), 4);
      assert.equal(await links.nth(0).getAttribute("aria-current"), "location");
      assert.equal(await links.nth(1).getAttribute("href"), "#installation");
      assert.equal(await links.nth(2).getAttribute("data-deep"), "");
      assert.equal((await links.nth(2).textContent())?.trim(), "Vite plugin");
    });

    await step("toc: the scrollTo command moves the current link", async () => {
      const root = page.locator("toc-basic").first();
      await root.evaluate((el) => {
        // Commands are installed on the compiled element at runtime.
        const commandHost = el as unknown as { scrollTo(value: string): void };
        commandHost.scrollTo("verification");
      });
      assert.equal(
        await root.locator("[data-part='link']").nth(3).getAttribute("aria-current"),
        "location",
      );
      assert.equal(
        await root.locator("[data-part='item'][data-value='verification']").getAttribute("data-active"),
        "",
      );
    });

    await step("toc: arrow, Home and End keys move aria-current", async () => {
      const root = page.locator("toc-basic").first();
      const links = root.locator("[data-part='link']");

      await links.nth(0).focus();
      await page.keyboard.press("ArrowDown");
      assert.equal(await links.nth(1).getAttribute("aria-current"), "location");

      await links.nth(1).focus();
      await page.keyboard.press("End");
      assert.equal(await links.nth(3).getAttribute("aria-current"), "location");

      await links.nth(3).focus();
      await page.keyboard.press("Home");
      assert.equal(await links.nth(0).getAttribute("aria-current"), "location");
    });
  }));
