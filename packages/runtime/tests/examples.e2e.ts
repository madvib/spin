import { test } from "bun:test";
/**
 * E2E: the library's EXAMPLES — the product's own markup.
 *
 * The examples are the markup a user copies, each compiled into its own
 * element. They were ungated, and a broken example reached the reference
 * app unnoticed — a thumb without an index, a scope whose declared
 * default never reached the machine.
 *
 * This suite mounts the examples and asserts the two things a broken
 * example breaks: the machine's state, and the page's silence.
 */

import { strict as assert } from "node:assert";
import { runComponentSuite, step } from "./harness.ts";

/** The example's element: the machine and the example's stem. */
const exampleTag = (machine: string, stem: string): string =>
  `${machine}-${stem}`;

test("spin examples e2e", () =>
  runComponentSuite({
    port: 5253,
    route: "/#/components/component-slider",
    ready: "slider-basic",
    app: "apps/reference",
  }, async ({ page }) => {
    await step("the examples mount", async () => {
      // The slider's seven examples, each its own element.
      for (
        const stem of [
          "basic",
          "fractional",
          "marks",
          "range",
          "stepped",
          "ticks",
          "vertical",
        ]
      ) {
        const tag = exampleTag("slider", stem);
        const count = await page.locator(tag).count();
        assert.equal(count, 1, `${tag} is on the page`);
      }
    });

    await step("a scope's declared default reaches the machine", async () => {
      // The blind spot: every suite asserted a GESTURE, and a declared
      // default that never arrived looked like a correct start.
      // The element's id carries a page-load counter, so the thumb is
      // found by the example's element and the slider's role.
      const thumb = page.locator("slider-basic [role='slider']").first();
      await thumb.waitFor({ state: "attached", timeout: 5000 });
      assert.equal(
        await thumb.getAttribute("aria-valuenow"),
        "50",
        "the basic example starts at its declared default",
      );
    });

    await step("the markup binds the machine's state, typed", async () => {
      // The class is an OBJECT: its keys are the utilities and its values
      // are the conditions, so the class follows the machine — no
      // `data-[…]:` hook in sight. Idle carries text-muted; focus swaps
      // to text-primary — both read from the rendered class list.
      const readout = page.locator("slider-basic .type-code").first();
      await readout.waitFor({ state: "attached", timeout: 5000 });
      assert.equal(
        await readout.evaluate((el) => el.classList.contains("text-muted")),
        true,
        "the idle readout carries the muted text class",
      );
      await page.locator("slider-basic [role='slider']").first().focus();
      assert.equal(
        await readout.evaluate((el) => el.classList.contains("text-primary")),
        true,
        "the focused readout carries the primary text class",
      );
    });

    await step("the focus ring follows the focused thumb only", async () => {
      // Per-thumb conditions: focusing thumb 0 rings only that thumb.
      // The focused thumb must carry the ring utilities, and the range
      // must contain exactly one ringed thumb — no more, no fewer.
      const thumbs = page.locator("slider-range [role='slider']");
      await thumbs.first().waitFor({ state: "attached", timeout: 5000 });
      await thumbs.nth(0).focus();
      assert.equal(
        await thumbs.nth(0).evaluate((el) => el.classList.contains("ring-2")),
        true,
        "the focused thumb carries the ring width",
      );
      assert.equal(
        await thumbs.nth(0).evaluate((el) =>
          el.classList.contains("ring-border-strong")
        ),
        true,
        "the focused thumb carries the ring colour",
      );
      assert.equal(
        await page.locator("slider-range .ring-2").count(),
        1,
        "exactly one thumb in the range is ringed",
      );
    });

    await step("the thumbs render where their values are", async () => {
      // Rendering, not just state: the thumb's inline position must match
      // its value on a 0..100 track. basic declares [50] — halfway.
      const thumb = page.locator("slider-basic [role='slider']").first();
      await thumb.waitFor({ state: "attached", timeout: 5000 });
      const style = await thumb.getAttribute("style") ?? "";
      assert.match(
        style,
        /inset-inline-start:\s*50%/,
        `the thumb sits at 50% (got "${style}")`,
      );
      // Range: two thumbs at 20 and 80.
      const thumbs = page.locator("slider-range [role='slider']");
      const s0 = await thumbs.nth(0).getAttribute("style") ?? "";
      const s1 = await thumbs.nth(1).getAttribute("style") ?? "";
      assert.match(
        s0,
        /inset-inline-start:\s*20%/,
        `thumb 0 at 20% (got "${s0}")`,
      );
      assert.match(
        s1,
        /inset-inline-start:\s*80%/,
        `thumb 1 at 80% (got "${s1}")`,
      );
    });

    await step("every example's machine has a state", async () => {
      // A machine that never started has no value: the thumb's aria is
      // the observable.
      const thumbs = page.locator("[role='slider']");
      const count = await thumbs.count();
      assert.ok(count >= 7, `the examples rendered their thumbs (${count})`);
      for (let i = 0; i < count; i += 1) {
        const value = await thumbs.nth(i).getAttribute("aria-valuenow");
        assert.notEqual(value, null, "every thumb reports a value");
      }
    });
    await step("tabs: click, ArrowRight, Home, and aria-selected/tabpanel sync", async () => {
      await page.goto("http://127.0.0.1:5253/#/components/component-tabs", {
        waitUntil: "load",
      });
      const tabs = page.locator("tabs-basic [role='tab']");
      const panels = page.locator("tabs-basic [role='tabpanel']");
      await tabs.first().waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
      assert.equal(await panels.nth(0).getAttribute("hidden"), null);
      assert.notEqual(await panels.nth(1).getAttribute("hidden"), null);

      await tabs.nth(1).click();
      assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
      assert.equal(await panels.nth(1).getAttribute("hidden"), null);
      assert.notEqual(await panels.nth(0).getAttribute("hidden"), null);

      await tabs.nth(1).focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await tabs.nth(2).getAttribute("aria-selected"), "true");
      await page.keyboard.press("Home");
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
    });

    await step("toc: ArrowDown, End, Home, and scrollTo command update aria-current", async () => {
      await page.goto("http://127.0.0.1:5253/#/components/component-toc", {
        waitUntil: "load",
      });
      const tocEl = page.locator("toc-basic").first();
      const links = page.locator("toc-basic a[data-part='link']");
      await links.first().waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await links.nth(0).getAttribute("aria-current"), "location");
      assert.equal(await links.nth(1).getAttribute("href"), "#installation");

      await tocEl.evaluate((el) => (el as unknown as { scrollTo(v: string): void }).scrollTo("installation"));
      assert.equal(await links.nth(1).getAttribute("aria-current"), "location");
      assert.equal(await links.nth(0).getAttribute("aria-current"), null);

      await links.nth(1).focus();
      await page.keyboard.press("ArrowDown");
      assert.equal(await links.nth(2).getAttribute("aria-current"), "location");
      assert.equal(await links.nth(2).getAttribute("data-deep"), "");

      await page.keyboard.press("End");
      assert.equal(await links.nth(3).getAttribute("aria-current"), "location");

      await page.keyboard.press("Home");
      assert.equal(await links.nth(0).getAttribute("aria-current"), "location");
    });

    await step("mode-picker: click cycles light -> dark -> system", async () => {
      await page.goto("http://127.0.0.1:5253/#/components/component-mode-picker", {
        waitUntil: "load",
      });
      const trigger = page.locator("main mode-picker-basic button[data-part='trigger']").first();
      await trigger.waitFor({ state: "attached", timeout: 5000 });
      const initial = await trigger.getAttribute("data-mode");
      assert.ok(
        initial === "light" || initial === "dark" || initial === "system",
        `initial mode valid (got "${initial}")`,
      );
      await trigger.click();
      const next = await trigger.getAttribute("data-mode");
      assert.notEqual(next, initial, "clicking trigger advances mode choice");
      await trigger.click();
      const third = await trigger.getAttribute("data-mode");
      assert.notEqual(third, next, "second click advances mode choice again");
    });

    await step("theme-picker: trigger opens listbox, ArrowDown + Enter selects, Escape closes", async () => {
      await page.goto("http://127.0.0.1:5253/#/components/component-theme-picker", {
        waitUntil: "load",
      });
      const trigger = page.locator("main theme-picker-basic button[data-part='trigger']").first();
      const label = page.locator("main theme-picker-basic [data-part='triggerLabel']").first();
      const listbox = page.locator("main theme-picker-basic [role='listbox']").first();
      await trigger.waitFor({ state: "attached", timeout: 5000 });
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      assert.equal(await label.textContent(), "silk");

      await trigger.click();
      assert.equal(await trigger.getAttribute("aria-expanded"), "true");
      await listbox.focus();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      assert.notEqual(await label.textContent(), "silk");

      await trigger.click();
      assert.equal(await trigger.getAttribute("aria-expanded"), "true");
      await page.keyboard.press("Escape");
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    });
  }));
