import { test } from "bun:test";
/**
 * E2E: browser interactions for the form/display primitives in batch 1.
 * Each component is opened from its own gallery route, then driven through
 * the markup the library actually ships — no fixtures or mocks.
 */
import { strict as assert } from "node:assert";
import { openComponent, runComponentSuite, step } from "../harness.ts";

const PORT = 5261;
/** A one-pixel portrait: loads offline, so the avatar's load path is real. */
const PORTRAIT =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

test("component interactions batch 1", () =>
  runComponentSuite({
    port: PORT,
    route: "/#/components/component-angle-slider",
    ready: "angle-slider-basic",
  }, async ({ page }) => {
    /** The compiled example elements expose their machine commands directly. */
    const command = (host: string, name: string, ...args: unknown[]) =>
      page.locator(`main ${host}`).evaluate((el, data) => {
        const target = el as unknown as Record<
          string,
          (...values: unknown[]) => void
        >;
        const fn = target[data.name];
        if (typeof fn !== "function") {
          throw new Error(`the example has no ${data.name} command`);
        }
        fn(...data.args);
      }, { name, args });

    await openComponent(page, PORT, "angle-slider", "angle-slider-basic");

    await step("angle-slider: the dial starts at its declared angle", async () => {
      const thumb = page.locator("angle-slider-basic [role='slider']").first();
      await thumb.waitFor({ state: "attached" });
      assert.equal(await thumb.getAttribute("aria-valuenow"), "45");
      assert.equal(await thumb.getAttribute("aria-valuemin"), "0");
      assert.equal(await thumb.getAttribute("aria-valuemax"), "359");
      assert.equal(await thumb.getAttribute("aria-label"), "Angle");
      assert.equal(
        await page.locator("angle-slider-basic [data-part='hidden-input']").inputValue(),
        "45",
      );
      assert.equal(
        (await page.locator("angle-slider-basic .stat-value").textContent())?.trim(),
        "45°",
      );
    });

    await step("angle-slider: a press on the rim jumps to that angle", async () => {
      const control = page.locator("angle-slider-basic [data-part='control']");
      await control.waitFor({ state: "attached" });
      const box = await control.boundingBox();
      assert.ok(box);
      // three o'clock on the dial is 90 degrees; the thumb starts at 45.
      await control.click({ position: { x: box.width * 0.9, y: box.height / 2 } });
      const thumb = page.locator("angle-slider-basic [role='slider']").first();
      const value = Number(await thumb.getAttribute("aria-valuenow"));
      assert.ok(value >= 85 && value <= 95, `the dial follows the press (got ${value})`);
      assert.equal(
        await page.locator("angle-slider-basic [data-part='hidden-input']").inputValue(),
        String(value),
      );
    });

    await step("angle-slider: arrows step and Home/End jump the angle", async () => {
      const thumb = page.locator("angle-slider-basic [role='slider']").first();
      await thumb.focus();
      await page.keyboard.press("Home");
      assert.equal(await thumb.getAttribute("aria-valuenow"), "0");
      await page.keyboard.press("ArrowRight");
      assert.equal(await thumb.getAttribute("aria-valuenow"), "1");
      await page.keyboard.press("End");
      assert.equal(await thumb.getAttribute("aria-valuenow"), "359");
    });

    await step("angle-slider: setValue drives the dial, readout and input", async () => {
      await command("angle-slider-basic", "setValue", 123);
      assert.equal(
        await page.locator("angle-slider-basic [role='slider']").getAttribute("aria-valuenow"),
        "123",
      );
      assert.equal(
        await page.locator("angle-slider-basic [data-part='hidden-input']").inputValue(),
        "123",
      );
      assert.equal(
        (await page.locator("angle-slider-basic .stat-value").textContent())?.trim(),
        "123°",
      );
    });

    await openComponent(page, PORT, "avatar", "avatar-fallback");

    await step("avatar: the fallback is the labelled image until a portrait loads", async () => {
      const fallback = page.locator("avatar-fallback [data-part='fallback']");
      await fallback.waitFor({ state: "attached" });
      // `show` is structural: with no src the <img> is not in the DOM at
      // all, so the fallback's own contract is the initial observable.
      assert.equal(await page.locator("avatar-fallback [data-part='root']").count(), 1);
      assert.equal(await fallback.getAttribute("role"), "img");
      assert.equal(await fallback.getAttribute("aria-label"), "Quinn Reyes");
      assert.equal((await fallback.textContent())?.trim(), "QR");
      assert.equal(await fallback.getAttribute("data-state"), "visible");
    });

    await step("avatar: a loaded src reveals the portrait and hides the fallback", async () => {
      await command("avatar-fallback", "setSrc", PORTRAIT);
      await page.waitForFunction(() =>
        document.querySelector("avatar-fallback img")
          ?.getAttribute("data-state") === "visible");
      const image = page.locator("avatar-fallback img");
      assert.equal(await image.getAttribute("src"), PORTRAIT);
      assert.equal(await image.getAttribute("data-state"), "visible");
      assert.equal(await image.getAttribute("alt"), "Quinn Reyes");
      assert.equal(await page.locator("avatar-fallback [data-part='root']").count(), 1);
    });

    await step("avatar: an error state keeps the fallback visible", async () => {
      await command("avatar-fallback", "setError");
      const fallback = page.locator("avatar-fallback [data-part='fallback']");
      await fallback.waitFor({ state: "attached" });
      assert.equal(await fallback.getAttribute("role"), "img");
      assert.equal(await fallback.getAttribute("aria-label"), "Quinn Reyes");
      assert.equal((await fallback.textContent())?.trim(), "QR");
      assert.equal(await fallback.getAttribute("data-state"), "visible");
    });

    await step("avatar: a named portrait keeps its initials behind the image", async () => {
      // Seed a local src so both branches are mounted regardless of what
      // the gallery's pravatar request did.
      await command("avatar-basic", "setSrc", PORTRAIT);
      const image = page.locator("avatar-basic img");
      await image.waitFor({ state: "attached" });
      assert.equal(await image.getAttribute("alt"), "Paula Aster");
      await command("avatar-basic", "setSrc", "");
      const fallback = page.locator("avatar-basic [data-part='fallback']");
      await fallback.waitFor({ state: "attached" });
      assert.equal((await fallback.textContent())?.trim(), "PA");
      assert.equal(await fallback.getAttribute("data-state"), "visible");
    });

    await openComponent(page, PORT, "mode-picker", "mode-picker-basic");

    await step("mode-picker: the trigger starts on system and names the next choice", async () => {
      const trigger = page.locator("[id^='mode-picker:mode-picker-basic-mode-1:trigger']");
      await trigger.waitFor({ state: "attached" });
      assert.equal(await trigger.getAttribute("data-mode"), "system");
      assert.equal(await trigger.getAttribute("aria-label"), "Switch to light mode");
    });

    await step("mode-picker: clicking cycles light -> dark -> system -> light", async () => {
      const trigger = page.locator("[id^='mode-picker:mode-picker-basic-mode-1:trigger']");
      await command("mode-picker-basic", "setValue", "light");
      assert.equal(await trigger.getAttribute("data-mode"), "light");
      await trigger.click();
      assert.equal(await trigger.getAttribute("data-mode"), "dark");
      assert.equal(await trigger.getAttribute("aria-label"), "Switch to system mode");
      await trigger.click();
      assert.equal(await trigger.getAttribute("data-mode"), "system");
      await trigger.click();
      assert.equal(await trigger.getAttribute("data-mode"), "light");
    });

    await step("mode-picker: setValue updates the mode and the icon", async () => {
      const trigger = page.locator("[id^='mode-picker:mode-picker-basic-mode-1:trigger']");
      await command("mode-picker-basic", "setValue", "dark");
      assert.equal(await trigger.getAttribute("data-mode"), "dark");
      assert.equal(await trigger.getAttribute("aria-label"), "Switch to system mode");
      assert.equal(
        await trigger.locator("[data-part='icon']").getAttribute("data-mode"),
        "dark",
      );
    });

    await step("mode-picker: the pill shows the current choice as text", async () => {
      const trigger = page.locator("[id^='mode-picker:mode-picker-pill-mode-1:trigger']");
      await trigger.waitFor({ state: "attached" });
      await command("mode-picker-pill", "setValue", "system");
      assert.equal(await trigger.getAttribute("data-mode"), "system");
      assert.equal(
        (await trigger.locator("[data-part='label']").textContent())?.trim(),
        "system",
      );
    });

    await openComponent(page, PORT, "pagination", "pagination-basic");

    await step("pagination: page one is current and the back triggers are disabled", async () => {
      const current = page.locator("pagination-basic [data-part='item'][aria-current='page']");
      await current.waitFor({ state: "attached" });
      assert.equal((await current.textContent())?.trim(), "1");
      assert.equal(
        await page.locator("pagination-basic [data-part='first']").isDisabled(),
        true,
      );
      assert.equal(
        await page.locator("pagination-basic [data-part='prev']").isDisabled(),
        true,
      );
      assert.equal(
        await page.locator("pagination-basic [data-part='next']").isDisabled(),
        false,
      );
    });

    await step("pagination: next and number buttons move the current page", async () => {
      const current = page.locator("pagination-basic [data-part='item'][aria-current='page']");
      await page.locator("pagination-basic [data-part='next']").click();
      assert.equal((await current.textContent())?.trim(), "2");
      await page.locator("pagination-basic [data-part='item'][aria-label='page 4']").click();
      assert.equal((await current.textContent())?.trim(), "4");
    });

    await step("pagination: last and first buttons jump to the ends", async () => {
      const current = page.locator("pagination-basic [data-part='item'][aria-current='page']");
      await page.locator("pagination-basic [data-part='last']").click();
      assert.equal((await current.textContent())?.trim(), "10");
      assert.equal(
        await page.locator("pagination-basic [data-part='next']").isDisabled(),
        true,
      );
      await page.locator("pagination-basic [data-part='first']").click();
      assert.equal((await current.textContent())?.trim(), "1");
      assert.equal(
        await page.locator("pagination-basic [data-part='prev']").isDisabled(),
        true,
      );
    });

    await step("pagination: Enter on the focused next trigger advances the page", async () => {
      await page.locator("pagination-basic [data-part='next']").focus();
      await page.keyboard.press("Enter");
      assert.equal(
        (await page.locator(
          "pagination-basic [data-part='item'][aria-current='page']",
        ).textContent())?.trim(),
        "2",
      );
    });

    await step("pagination: setPage jumps straight to a page", async () => {
      await command("pagination-basic", "setPage", 7);
      assert.equal(
        (await page.locator(
          "pagination-basic [data-part='item'][aria-current='page']",
        ).textContent())?.trim(),
        "7",
      );
    });

    await openComponent(page, PORT, "pagination", "pagination-dropdown");

    await step("pagination: choosing a page from the dropdown moves the page", async () => {
      const host = page.locator("pagination-dropdown");
      const readout = host.getByText(/^Page \d+ of \d+$/);
      await readout.waitFor({ state: "attached" });
      assert.equal((await readout.textContent())?.trim(), "Page 1 of 10");
      await host.locator("select[aria-label='Go to page']").selectOption("4");
      assert.equal((await readout.textContent())?.trim(), "Page 4 of 10");
      assert.equal(
        await host.locator("select[aria-label='Go to page']").inputValue(),
        "4",
      );
    });

    await openComponent(page, PORT, "rating-group", "rating-group-basic");

    await step("rating-group: the seeded half rating binds the radio and readout", async () => {
      await page.locator("rating-group-basic [data-part='input']").waitFor({
        state: "attached",
      });
      assert.equal(
        await page.locator("rating-group-basic [data-part='input']").inputValue(),
        "3.5",
      );
      assert.equal(
        await page.locator("rating-group-basic [role='radiogroup']").count(),
        1,
      );
      const fourth = page.locator(
        "rating-group-basic [role='radio'][aria-label='4 stars']",
      );
      assert.equal(await fourth.getAttribute("aria-checked"), "true");
      assert.equal(await fourth.getAttribute("data-checked"), "");
      assert.equal(
        (await page.locator("rating-group-basic").getByText(/^You rated this /).textContent())?.trim(),
        "You rated this 3.5 stars",
      );
    });

    await step("rating-group: hover previews a star and clicking commits it", async () => {
      const second = page.locator(
        "rating-group-basic [role='radio'][aria-label='2 stars']",
      );
      await second.hover();
      assert.equal(await second.getAttribute("data-highlighted"), "");
      await second.click();
      assert.equal(
        await page.locator("rating-group-basic [data-part='input']").inputValue(),
        "2",
      );
      assert.equal(await second.getAttribute("aria-checked"), "true");
      await page.mouse.move(0, 0);
    });

    await step("rating-group: End, Home and arrows step by half stars", async () => {
      await page.locator(
        "rating-group-basic [role='radio'][aria-label='4 stars']",
      ).focus();
      const input = page.locator("rating-group-basic [data-part='input']");
      await page.keyboard.press("End");
      assert.equal(await input.inputValue(), "5");
      await page.keyboard.press("Home");
      assert.equal(await input.inputValue(), "1");
      await page.keyboard.press("ArrowRight");
      assert.equal(await input.inputValue(), "1.5");
      assert.equal(
        await page.locator(
          "rating-group-basic [role='radio'][aria-label='2 stars']",
        ).getAttribute("aria-checked"),
        "true",
      );
    });

    await step("rating-group: setValue and clearValue commands drive the rating", async () => {
      const input = page.locator("rating-group-basic [data-part='input']");
      await command("rating-group-basic", "setValue", 4);
      assert.equal(await input.inputValue(), "4");
      assert.equal(
        await page.locator(
          "rating-group-basic [role='radio'][aria-label='4 stars']",
        ).getAttribute("aria-checked"),
        "true",
      );
      assert.equal(
        (await page.locator("rating-group-basic").getByText(/^You rated this /).textContent())?.trim(),
        "You rated this 4 stars",
      );
      await command("rating-group-basic", "clearValue");
      assert.equal(await input.inputValue(), "-1");
      assert.equal(
        await page.locator(
          "rating-group-basic [role='radio'][aria-label='1 stars']",
        ).getAttribute("aria-checked"),
        "true",
      );
    });

    await openComponent(page, PORT, "slider", "slider-basic");

    await step("slider: the thumb starts at its declared value and readout", async () => {
      const thumb = page.locator("slider-basic [role='slider']").first();
      await thumb.waitFor({ state: "attached" });
      assert.equal(await thumb.getAttribute("aria-valuenow"), "50");
      assert.equal(await thumb.getAttribute("aria-valuemin"), "0");
      assert.equal(await thumb.getAttribute("aria-valuemax"), "100");
      assert.equal(
        (await page.locator("slider-basic [data-part='value-text']").textContent())?.trim(),
        "50",
      );
      assert.equal(await page.locator("slider-basic input[hidden]").inputValue(), "50");
    });

    await step("slider: pressing the track moves the thumb to that point", async () => {
      const track = page.locator("slider-basic [data-part='track']");
      await track.waitFor({ state: "attached" });
      const box = await track.boundingBox();
      assert.ok(box);
      await track.click({ position: { x: box.width * 0.2, y: box.height / 2 } });
      const value = Number(
        await page.locator("slider-basic [role='slider']").getAttribute("aria-valuenow"),
      );
      assert.ok(value >= 19 && value <= 21, `the thumb follows the press (got ${value})`);
      assert.equal(
        await page.locator("slider-basic input[hidden]").inputValue(),
        String(value),
      );
      assert.equal(
        (await page.locator("slider-basic [data-part='value-text']").textContent())?.trim(),
        String(value),
      );
    });

    await step("slider: Home, End and arrows move the focused thumb", async () => {
      const thumb = page.locator("slider-basic [role='slider']").first();
      await thumb.focus();
      await page.keyboard.press("Home");
      assert.equal(await thumb.getAttribute("aria-valuenow"), "0");
      await page.keyboard.press("End");
      assert.equal(await thumb.getAttribute("aria-valuenow"), "100");
      await page.keyboard.press("ArrowLeft");
      assert.equal(await thumb.getAttribute("aria-valuenow"), "99");
    });

    await step("slider: setValue and increment commands drive the value", async () => {
      const thumb = page.locator("slider-basic [role='slider']").first();
      await command("slider-basic", "setValue", [35]);
      assert.equal(await thumb.getAttribute("aria-valuenow"), "35");
      await command("slider-basic", "increment", 0);
      assert.equal(await thumb.getAttribute("aria-valuenow"), "36");
      assert.equal(await page.locator("slider-basic input[hidden]").inputValue(), "36");
    });

    await step("slider: a range example commands its second thumb alone", async () => {
      const thumbs = page.locator("slider-range [role='slider']");
      await thumbs.first().waitFor({ state: "attached" });
      assert.equal(await thumbs.nth(0).getAttribute("aria-valuenow"), "20");
      assert.equal(await thumbs.nth(1).getAttribute("aria-valuenow"), "80");
      await command("slider-range", "setThumbValue", 1, 60);
      assert.equal(await thumbs.nth(0).getAttribute("aria-valuenow"), "20");
      assert.equal(await thumbs.nth(1).getAttribute("aria-valuenow"), "60");
    });

    await openComponent(page, PORT, "steps", "steps-basic");

    await step("steps: the seeded step marks its item, panel and readout", async () => {
      const triggers = page.locator("steps-basic [data-part='trigger']");
      await triggers.first().waitFor({ state: "attached" });
      assert.equal(await triggers.count(), 4);
      assert.equal(await triggers.nth(0).getAttribute("data-state"), "complete");
      assert.equal(await triggers.nth(1).getAttribute("data-state"), "current");
      assert.equal(await triggers.nth(2).getAttribute("data-state"), "upcoming");
      assert.equal(
        (await page.locator("steps-basic").getByText(/^Step \d+ of \d+$/).textContent())?.trim(),
        "Step 2 of 4",
      );
      // The example's base class hides panels via CSS too, so assert the
      // machine-owned hidden attribute on the three inactive panels.
      assert.equal(
        await page.locator("steps-basic [role='tabpanel'][hidden]").count(),
        3,
      );
      const panels = page.locator("steps-basic [role='tabpanel']");
      assert.equal((await panels.nth(1).textContent())?.trim(), "Shipping");
    });

    await step("steps: Next and Back advance and retreat the step", async () => {
      const triggers = page.locator("steps-basic [data-part='trigger']");
      await page.locator("steps-basic [data-part='next-trigger']").click();
      assert.equal(await triggers.nth(2).getAttribute("data-state"), "current");
      assert.equal(
        (await page.locator("steps-basic").getByText(/^Step \d+ of \d+$/).textContent())?.trim(),
        "Step 3 of 4",
      );
      await page.locator("steps-basic [data-part='prev-trigger']").click();
      assert.equal(await triggers.nth(1).getAttribute("data-state"), "current");
      assert.equal(
        (await page.locator("steps-basic").getByText(/^Step \d+ of \d+$/).textContent())?.trim(),
        "Step 2 of 4",
      );
    });

    await step("steps: clicking a trigger jumps to that step", async () => {
      const triggers = page.locator("steps-basic [data-part='trigger']");
      await triggers.nth(3).click();
      assert.equal(await triggers.nth(3).getAttribute("data-state"), "current");
      assert.equal(
        (await page.locator("steps-basic").getByText(/^Step \d+ of \d+$/).textContent())?.trim(),
        "Step 4 of 4",
      );
      assert.equal(
        (await page.locator("steps-basic [role='tabpanel']").nth(3).textContent())?.trim(),
        "Review",
      );
    });

    await step("steps: arrows, End and Home keys move between steps", async () => {
      const triggers = page.locator("steps-basic [data-part='trigger']");
      await triggers.nth(3).focus();
      await page.keyboard.press("ArrowLeft");
      assert.equal(await triggers.nth(2).getAttribute("data-state"), "current");
      await page.keyboard.press("End");
      assert.equal(await triggers.nth(3).getAttribute("data-state"), "current");
      await page.keyboard.press("Home");
      assert.equal(await triggers.nth(0).getAttribute("data-state"), "current");
    });

    await step("steps: setStep and resetStep commands move the index", async () => {
      const progress = page.locator("steps-basic [role='progressbar']");
      await command("steps-basic", "setStep", 2);
      assert.equal(
        (await page.locator("steps-basic").getByText(/^Step \d+ of \d+$/).textContent())?.trim(),
        "Step 3 of 4",
      );
      assert.equal(await progress.getAttribute("aria-valuenow"), "50");
      await command("steps-basic", "resetStep");
      assert.equal(
        (await page.locator("steps-basic").getByText(/^Step \d+ of \d+$/).textContent())?.trim(),
        "Step 1 of 4",
      );
      assert.equal(await progress.getAttribute("aria-valuenow"), "0");
    });

    await openComponent(page, PORT, "toggle-group", "toggle-group-basic");

    await step("toggle-group: one radio starts selected under a radiogroup", async () => {
      const root = page.locator("toggle-group-basic [data-part='root']");
      await root.waitFor({ state: "attached" });
      assert.equal(await root.getAttribute("role"), "radiogroup");
      const items = page.locator("toggle-group-basic [data-part='item']");
      assert.equal(await items.count(), 3);
      assert.equal(await items.nth(0).getAttribute("aria-checked"), "true");
      assert.equal(await items.nth(0).getAttribute("data-state"), "on");
      assert.equal(await items.nth(1).getAttribute("aria-checked"), "false");
      assert.equal(await items.nth(1).getAttribute("data-state"), "off");
      assert.equal((await items.nth(2).textContent())?.trim(), "Right");
    });

    await step("toggle-group: clicking an item moves the single selection", async () => {
      const items = page.locator("toggle-group-basic [data-part='item']");
      await items.nth(1).click();
      assert.equal(await items.nth(1).getAttribute("aria-checked"), "true");
      assert.equal(await items.nth(1).getAttribute("data-state"), "on");
      assert.equal(await items.nth(0).getAttribute("aria-checked"), "false");
      assert.equal(await items.nth(0).getAttribute("data-state"), "off");
    });

    await step("toggle-group: arrows rove focus and wrap at the ends", async () => {
      const items = page.locator("toggle-group-basic [data-part='item']");
      await items.nth(1).focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await items.nth(2).getAttribute("data-focus"), "");
      await page.keyboard.press("ArrowRight");
      assert.equal(await items.nth(0).getAttribute("data-focus"), "");
      await page.keyboard.press("Home");
      assert.equal(await items.nth(0).getAttribute("data-focus"), "");
      await page.keyboard.press("End");
      assert.equal(await items.nth(2).getAttribute("data-focus"), "");
    });

    await step("toggle-group: setValue selects an item directly", async () => {
      await command("toggle-group-basic", "setValue", ["right"]);
      assert.equal(
        await page.locator("toggle-group-basic [data-part='item']").nth(2)
          .getAttribute("aria-checked"),
        "true",
      );
      assert.equal(
        await page.locator("toggle-group-basic [data-part='item']").nth(2)
          .getAttribute("data-state"),
        "on",
      );
    });

    await step("toggle-group: the multiple example presses items independently", async () => {
      const items = page.locator("toggle-group-multiple [data-part='item']");
      await items.first().waitFor({ state: "attached" });
      assert.equal(
        await page.locator("toggle-group-multiple [data-part='root']").getAttribute("role"),
        "group",
      );
      assert.equal(await items.nth(0).getAttribute("aria-pressed"), "true");
      assert.equal(await items.nth(1).getAttribute("aria-pressed"), "false");
      await command("toggle-group-multiple", "setValue", ["italic"]);
      assert.equal(await items.nth(0).getAttribute("aria-pressed"), "false");
      assert.equal(await items.nth(1).getAttribute("aria-pressed"), "true");
      assert.equal(await items.nth(1).getAttribute("data-state"), "on");
    });
    await openComponent(page, PORT, "tabs", "tabs-basic");

    await step("tabs: click and arrow keys swap the selected panel", async () => {
      const tabs = page.locator("tabs-basic [role='tab']");
      const panels = page.locator("tabs-basic [role='tabpanel']");
      await tabs.first().waitFor({ state: "attached" });
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
      assert.equal(await panels.nth(0).getAttribute("hidden"), null);

      await tabs.nth(1).click();
      assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
      assert.equal(await panels.nth(1).getAttribute("hidden"), null);

      await tabs.nth(1).focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await tabs.nth(2).getAttribute("aria-selected"), "true");
      await page.keyboard.press("Home");
      assert.equal(await tabs.nth(0).getAttribute("aria-selected"), "true");
    });
  }));
