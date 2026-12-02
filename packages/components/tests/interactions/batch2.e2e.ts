import { test } from "bun:test";
/**
 * Per-component interactions — overlays, navigation and selection (batch 2).
 *
 * Every step drives the product's own example markup and asserts what a
 * user can observe: aria state, readout text, highlighted/selected rows,
 * and the native popover's open state. No machine internals, no mocks.
 */
import { strict as assert } from "node:assert";
import { type Page } from "playwright-core";
import {
  delay,
  openComponent,
  runComponentSuite,
  step,
} from "../harness.ts";

const PORT = 5262;

/** Wait for the first main listbox-basic option to own the highlight. */
const waitForHighlight = (page: Page, value: string): Promise<unknown> =>
  page.waitForFunction((expected) => {
    const root = document.querySelector("main listbox-basic");
    const option = root?.querySelector(
      `[role='option'][data-value='${expected}'][data-highlighted]`,
    );
    return option !== null && option !== undefined;
  }, value);

test("component interactions: batch 2", () =>
  runComponentSuite(
    {
      port: PORT,
      route: "/#/components/component-combobox",
      ready: "combobox-basic",
    },
    async ({ page }) => {
      // --------------------------------------------------------------
      // cascade-select: trigger opens a level stack; choosing a branch
      // reveals its children, and a leaf commits the full path.
      // --------------------------------------------------------------
      await step("cascade-select: closed trigger shows the region placeholder", async () => {
        await openComponent(page, PORT, "cascade-select", "cascade-select-basic");
        const trigger = page.locator("cascade-select-basic [role='combobox']").first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await trigger.getAttribute("data-state"), "closed");
        assert.match(
          await page.locator("cascade-select-basic [data-part='value-text']")
            .first().textContent() ?? "",
          /Select region/,
        );
      });

      await step("cascade-select: clicking the trigger opens the first level", async () => {
        const trigger = page.locator("cascade-select-basic [role='combobox']").first();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page.locator("cascade-select-basic [role='listbox']").first()
            .getAttribute("data-state"),
          "open",
        );
        const rows = page.locator("cascade-select-basic [role='treeitem']");
        assert.equal(await rows.count(), 2);
        assert.match(await rows.nth(0).textContent() ?? "", /Asia/);
        assert.match(await rows.nth(1).textContent() ?? "", /Europe/);
      });

      await step("cascade-select: a branch reveals children and a leaf commits the path", async () => {
        const asia = page.locator(
          "cascade-select-basic [role='treeitem'][data-value='asia']",
        );
        await asia.click();
        const india = page.locator(
          "cascade-select-basic [role='treeitem']",
          { hasText: "India" },
        ).first();
        await india.waitFor({ state: "attached", timeout: 5000 });
        assert.match(await india.textContent() ?? "", /India/);
        await india.click();
        const trigger = page.locator("cascade-select-basic [role='combobox']").first();
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.match(
          await page.locator("cascade-select-basic [data-part='value-text']")
            .first().textContent() ?? "",
          /India/,
        );
      });

      await step("cascade-select: keyboard opens with a highlight and Escape dismisses", async () => {
        const trigger = page.locator("cascade-select-basic [role='combobox']").first();
        await trigger.focus();
        await page.keyboard.press("ArrowDown");
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page.locator("cascade-select-basic [role='treeitem'][data-value='asia']")
            .getAttribute("data-highlighted"),
          "",
        );
        const content = page.locator("cascade-select-basic [role='listbox']").first();
        assert.match(await content.getAttribute("aria-activedescendant") ?? "", /asia/);
        await content.focus();
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      });
      // --------------------------------------------------------------
      // combobox: field opens the listbox, arrows walk, Enter commits,
      // Escape closes, and a multiple field stays open on selection.
      // --------------------------------------------------------------
      await step("combobox: closed field advertises its popup and options", async () => {
        await openComponent(page, PORT, "combobox", "combobox-basic");
        const input = page.locator("combobox-basic input[role='combobox']").first();
        await input.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await input.getAttribute("aria-expanded"), "false");
        assert.equal(await input.getAttribute("data-state"), "closed");
        const options = page.locator("combobox-basic [role='option']");
        assert.equal(await options.count(), 4);
        assert.match(await options.nth(0).textContent() ?? "", /Apple/);
      });

      await step("combobox: clicking the input opens the listbox", async () => {
        const input = page.locator("combobox-basic input[role='combobox']").first();
        await input.click();
        assert.equal(await input.getAttribute("aria-expanded"), "true");
        assert.equal(await input.getAttribute("data-state"), "open");
        assert.equal(
          await page.locator("combobox-basic [role='listbox']").first()
            .getAttribute("data-state"),
          "open",
        );
      });

      await step("combobox: arrow walk highlights and Enter commits a value", async () => {
        const input = page.locator("combobox-basic input[role='combobox']").first();
        await input.focus();
        await page.keyboard.press("ArrowDown");
        const apricot = page.locator(
          "combobox-basic [role='option'][data-value='apricot']",
        );
        assert.equal(await apricot.getAttribute("data-highlighted"), "");
        assert.match(await input.getAttribute("aria-activedescendant") ?? "", /apricot/);

        await page.keyboard.press("Enter");
        assert.equal(await input.getAttribute("aria-expanded"), "false");
        assert.equal(await input.inputValue(), "Apricot");
        assert.equal(await apricot.getAttribute("data-selected"), "");
      });

      await step("combobox: Escape closes a reopened field without changing its value", async () => {
        const input = page.locator("combobox-basic input[role='combobox']").first();
        await input.click();
        assert.equal(await input.getAttribute("aria-expanded"), "true");
        await input.focus();
        await page.keyboard.press("Escape");
        assert.equal(await input.getAttribute("aria-expanded"), "false");
        assert.equal(await input.inputValue(), "Apricot");
      });

      await step("combobox: multiple selection keeps the panel open", async () => {
        await openComponent(page, PORT, "combobox", "combobox-multiple");
        const input = page.locator("combobox-multiple input[role='combobox']").first();
        await input.waitFor({ state: "attached", timeout: 5000 });
        await input.click();
        assert.equal(await input.getAttribute("aria-expanded"), "true");
        const js = page.locator(
          "combobox-multiple [role='option'][data-value='javascript']",
        );
        await js.click();
        assert.equal(await js.getAttribute("data-selected"), "");
        assert.equal(await input.getAttribute("aria-expanded"), "true");
        assert.match(
          await page.locator("combobox-multiple").first().textContent() ?? "",
          /JavaScript/,
        );
      });

      // --------------------------------------------------------------
      // listbox: the surface is always open, so pointer and keyboard
      // selection are both directly observable; the multiple example
      // starts with a seeded value and supports select-all.
      // --------------------------------------------------------------
      await step("listbox: the surface and its options render", async () => {
        await openComponent(page, PORT, "listbox", "listbox-basic");
        const surface = page.locator("main listbox-basic [role='listbox']").first();
        await surface.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await surface.getAttribute("tabindex"), "0");
        assert.match(await surface.getAttribute("aria-labelledby") ?? "", /listbox-basic/);
        const options = page.locator("main listbox-basic [role='option']");
        assert.equal(await options.count(), 4);
        assert.equal(await options.nth(0).getAttribute("aria-selected"), "false");
        assert.match(
          await page.locator("main listbox-basic [data-part='label']").first()
            .textContent() ?? "",
          /Launcher/,
        );
      });

      await step("listbox: a pointer click selects an option and updates the readout", async () => {
        const mail = page.locator("main listbox-basic [role='option'][data-value='mail']").first();
        await mail.click();
        assert.equal(await mail.getAttribute("aria-selected"), "true");
        assert.match(
          await page.locator("main listbox-basic [data-part='value-text']").first()
            .textContent() ?? "",
          /Mail/,
        );
      });

      await step("listbox: clicking another option commits it", async () => {
        const music = page.locator("main listbox-basic [role='option'][data-value='music']").first();
        await music.click();
        assert.equal(await music.getAttribute("aria-selected"), "true");
        assert.match(
          await page.locator("main listbox-basic [data-part='value-text']").first()
            .textContent() ?? "",
          /Music/,
        );
      });

      await step("listbox: focusing the surface and pressing Home highlights the first option", async () => {
        // The pointer steps leave a selection behind, so Home seeds the
        // highlight at a known row instead of inheriting the clicked option.
        const surface = page.locator("main listbox-basic [role='listbox']").first();
        await surface.waitFor({ state: "attached", timeout: 5000 });
        await surface.focus();
        await page.keyboard.press("Home");
        await waitForHighlight(page, "cal");
        const calendar = page.locator("main listbox-basic [role='option'][data-value='cal']").first();
        assert.equal(await calendar.getAttribute("data-highlighted"), "");
        assert.match(await surface.getAttribute("aria-activedescendant") ?? "", /item:cal/);
      });

      await step("listbox: ArrowDown and End move the highlight to known options", async () => {
        const surface = page.locator("main listbox-basic [role='listbox']").first();
        await page.keyboard.press("ArrowDown");
        await waitForHighlight(page, "mail");
        const mail = page.locator("main listbox-basic [role='option'][data-value='mail']").first();
        assert.equal(await mail.getAttribute("data-highlighted"), "");
        assert.match(await surface.getAttribute("aria-activedescendant") ?? "", /item:mail/);

        await page.keyboard.press("End");
        await waitForHighlight(page, "music");
        const music = page.locator("main listbox-basic [role='option'][data-value='music']").first();
        assert.equal(await music.getAttribute("data-highlighted"), "");
        assert.match(await surface.getAttribute("aria-activedescendant") ?? "", /item:music/);
      });

      await step("listbox: Home and Enter select the highlighted option", async () => {
        const surface = page.locator("main listbox-basic [role='listbox']").first();
        await page.keyboard.press("Home");
        await waitForHighlight(page, "cal");
        const calendar = page.locator("main listbox-basic [role='option'][data-value='cal']").first();
        assert.equal(await calendar.getAttribute("data-highlighted"), "");
        assert.match(await surface.getAttribute("aria-activedescendant") ?? "", /item:cal/);

        await page.keyboard.press("Enter");
        await page.waitForFunction(() => {
          const root = document.querySelector("main listbox-basic");
          const option = root?.querySelector(
            "[role='option'][data-value='cal'][data-highlighted]",
          );
          return option?.getAttribute("aria-selected") === "true";
        });
        assert.equal(await calendar.getAttribute("aria-selected"), "true");
        assert.match(
          await page.locator("main listbox-basic [data-part='value-text']").first()
            .textContent() ?? "",
          /Calendar/,
        );
      });

      await step("listbox: multiple list starts seeded and selects all with Ctrl+A", async () => {
        await openComponent(page, PORT, "listbox", "listbox-multiple");
        const options = page.locator("main listbox-multiple [role='option']");
        await options.first().waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await options.count(), 8);
        assert.equal(
          await page.locator("main listbox-multiple [role='option'][data-value='typescript']").first()
            .getAttribute("aria-selected"),
          "true",
        );
        const surface = page.locator("main listbox-multiple [role='listbox']").first();
        assert.equal(await surface.getAttribute("aria-multiselectable"), "true");

        const python = page.locator("main listbox-multiple [role='option'][data-value='python']").first();
        await python.click();
        assert.equal(await python.getAttribute("aria-selected"), "true");

        await surface.focus();
        await page.keyboard.press("Control+a");
        assert.equal(await options.nth(0).getAttribute("aria-selected"), "true");
        assert.equal(await options.nth(7).getAttribute("aria-selected"), "true");
      });

      // --------------------------------------------------------------
      // menu: trigger contract, roving highlight from both trigger and
      // content keys, Escape dismissal, and a hover-opened submenu whose
      // own arrows move the child highlight.
      // --------------------------------------------------------------
      await step("menu: closed trigger advertises the menu popup", async () => {
        await openComponent(page, PORT, "menu", "menu-basic");
        const trigger = page.locator("menu-basic button[data-part='trigger']").first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await trigger.getAttribute("data-state"), "closed");
        assert.equal(await trigger.getAttribute("aria-haspopup"), "menu");
      });

      await step("menu: the trigger keeps its quoted size token verbatim", async () => {
        const trigger = page.locator("menu-basic button[data-part='trigger']").first();
        const tokens = ((await trigger.getAttribute("class")) ?? "").split(/\s+/);
        assert.ok(tokens.includes("secondary"));
        assert.ok(tokens.includes("s-sm"));
      });

      await step("menu: ArrowDown on the trigger opens and highlights the first row", async () => {
        const trigger = page.locator("menu-basic button[data-part='trigger']").first();
        await trigger.focus();
        await page.keyboard.press("ArrowDown");
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        const items = page.locator("menu-basic [role='menuitem']");
        assert.equal(await items.count(), 3);
        assert.equal(await items.nth(0).getAttribute("data-highlighted"), "");
        assert.match(
          await page.locator("menu-basic [role='menu']").first()
            .getAttribute("aria-activedescendant") ?? "",
          /new/,
        );
      });

      await step("menu: arrows and Home/End rove the open menu's highlight", async () => {
        const items = page.locator("menu-basic [role='menuitem']");
        await page.locator("menu-basic [role='menu']").first().focus();
        await page.keyboard.press("ArrowDown");
        assert.equal(await items.nth(1).getAttribute("data-highlighted"), "");
        await page.keyboard.press("End");
        assert.equal(await items.nth(2).getAttribute("data-highlighted"), "");
        await page.keyboard.press("Home");
        assert.equal(await items.nth(0).getAttribute("data-highlighted"), "");
      });

      await step("menu: Escape dismisses the open menu", async () => {
        await page.keyboard.press("Escape");
        const trigger = page.locator("menu-basic button[data-part='trigger']").first();
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await trigger.getAttribute("data-state"), "closed");
      });

      await step("menu: keyboard open then Escape returns focus to the trigger", async () => {
        const trigger = page.locator("menu-basic button[data-part='trigger']").first();
        const triggerId = await trigger.getAttribute("id");
        await trigger.focus();
        await page.keyboard.press("ArrowDown");
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        await page.waitForFunction(
          (id: unknown) => document.activeElement?.id === id,
          triggerId,
          { timeout: 5000 },
        );
      });

      await step("menu: an outside press closes without stealing the new focus", async () => {
        const basic = page.locator("menu-basic button[data-part='trigger']").first();
        const nested = page.locator("menu-nested button[data-part='trigger']").first();
        const nestedContent = page.locator("menu-nested [data-part='content']").first();
        const nestedContentId = await nestedContent.getAttribute("id");
        await basic.click();
        assert.equal(await basic.getAttribute("aria-expanded"), "true");
        await nested.locator("span").first().click();
        assert.equal(await basic.getAttribute("aria-expanded"), "false");
        assert.equal(await nested.getAttribute("aria-expanded"), "true");
        await page.waitForFunction(
          (id: unknown) => document.activeElement?.id === id,
          nestedContentId,
          { timeout: 5000 },
        );
        await page.keyboard.press("Escape");
        assert.equal(await nested.getAttribute("aria-expanded"), "false");
      });

      await step("menu: hover opens a submenu and its arrows move the child highlight", async () => {
        await openComponent(page, PORT, "menu", "menu-nested");
        const trigger = page.locator("menu-nested button[data-part='trigger']").first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");

        await page.locator("menu-nested [role='menuitem'][data-value='notify']").hover();
        await delay(350);
        const submenu = page.locator("menu-nested [data-part='submenu-content']").first();
        assert.equal(await submenu.getAttribute("data-state"), "open");
        const children = page.locator("menu-nested [data-part='submenu-item']");
        assert.equal(await children.count(), 3);
        assert.match(await children.nth(0).textContent() ?? "", /Page on-call/);

        await page.locator("menu-nested [role='menu']").first().focus();
        await page.keyboard.press("ArrowDown");
        assert.equal(await children.nth(0).getAttribute("data-highlighted"), "");
      });

      // --------------------------------------------------------------
      // select: closed combobox trigger, hidden native select, click
      // pick, keyboard walk and Escape dismissal.
      // --------------------------------------------------------------
      await step("select: closed trigger and native select carry the options", async () => {
        await openComponent(page, PORT, "select", "select-with-overlapping-label");
        const trigger = page.locator(
          "select-with-overlapping-label [role='combobox']",
        ).first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await trigger.getAttribute("data-state"), "closed");
        assert.equal(
          await page.locator("select-with-overlapping-label select[data-part='hidden']")
            .first().locator("option").count(),
          4,
        );
        assert.equal(
          await page.locator("select-with-overlapping-label [role='option']").count(),
          4,
        );
      });

      await step("select: clicking the trigger opens the listbox", async () => {
        const trigger = page.locator(
          "select-with-overlapping-label [role='combobox']",
        ).first();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(
          await page.locator("select-with-overlapping-label [role='listbox']").first()
            .getAttribute("data-state"),
          "open",
        );
      });

      await step("select: picking an option closes and syncs the native value", async () => {
        const trigger = page.locator(
          "select-with-overlapping-label [role='combobox']",
        ).first();
        const solid = page.locator(
          "select-with-overlapping-label [role='option']",
          { hasText: "Solid" },
        ).first();
        await solid.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await solid.getAttribute("data-selected"), "");
        assert.match(
          await page.locator("select-with-overlapping-label [data-part='value-text']")
            .first().textContent() ?? "",
          /Solid/,
        );
        assert.equal(
          await page.locator("select-with-overlapping-label select[data-part='hidden']")
            .first().inputValue(),
          "Solid",
        );
      });

      await step("select: a reopened listbox walks with arrows and closes on Escape", async () => {
        const trigger = page.locator(
          "select-with-overlapping-label [role='combobox']",
        ).first();
        await trigger.focus();
        await page.keyboard.press("Enter");
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        const listbox = page.locator(
          "select-with-overlapping-label [role='listbox']",
        ).first();
        await listbox.focus();
        await page.keyboard.press("ArrowDown");
        assert.match(await listbox.getAttribute("aria-activedescendant") ?? "", /item/);
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(
          await page.locator("select-with-overlapping-label select[data-part='hidden']")
            .first().inputValue(),
          "Solid",
        );
      });

      // --------------------------------------------------------------
      // theme-picker: the dropdown example's trigger/listbox contract,
      // plus the inline swatches' selected-class token.
      // --------------------------------------------------------------
      await step("theme-picker: closed trigger reports the machine's current theme", async () => {
        await openComponent(page, PORT, "theme-picker", "theme-picker-basic");
        const trigger = page.locator(
          "theme-picker-basic button[data-part='trigger']",
        ).first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        const label = page.locator("theme-picker-basic [data-part='triggerLabel']").first();
        const swatch = page.locator("theme-picker-basic [data-part='triggerSwatch']").first();
        const current = (await label.textContent() ?? "").trim();
        assert.ok(current.length > 0, "the trigger names a theme");
        // The label and the swatch both read the machine's value, so this
        // holds even when the host app seeds a different initial theme.
        assert.equal(
          current,
          await swatch.getAttribute("data-swatch-theme"),
          "the trigger label reads the machine's current theme",
        );
      });

      await step("theme-picker: opening the listbox and clicking another theme updates the label", async () => {
        const trigger = page.locator(
          "theme-picker-basic button[data-part='trigger']",
        ).first();
        const label = page.locator("theme-picker-basic [data-part='triggerLabel']").first();
        const current = (await label.textContent() ?? "").trim();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        const options = page.locator(
          "theme-picker-basic [role='option']:not([aria-disabled='true'])",
        );
        const values = await options.evaluateAll((els) =>
          els.map((el) => el.getAttribute("data-value") ?? ""));
        const next = values.find((value) => value.length > 0 && value !== current);
        assert.ok(next !== undefined, "the list offers another theme");
        await page.locator(
          `theme-picker-basic [role='option'][data-value='${next}']`,
        ).click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(
          (await label.textContent() ?? "").trim(),
          next,
          "the label follows the clicked theme's value",
        );
      });

      await step("theme-picker: Escape closes the listbox without changing the theme", async () => {
        const trigger = page.locator(
          "theme-picker-basic button[data-part='trigger']",
        ).first();
        const label = page.locator("theme-picker-basic [data-part='triggerLabel']").first();
        const before = (await label.textContent() ?? "").trim();
        await trigger.click();
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        const listbox = page.locator("theme-picker-basic [role='listbox']").first();
        await listbox.focus();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Escape");
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(
          (await label.textContent() ?? "").trim(),
          before,
          "Escape keeps the chosen theme",
        );
      });

      await step("theme-picker: inline swatches move the selected ring on click", async () => {
        await openComponent(page, PORT, "theme-picker", "theme-picker-swatches");
        const swatches = page.locator("theme-picker-swatches [role='option']");
        await swatches.first().waitFor({ state: "attached", timeout: 5000 });
        const states = await swatches.evaluateAll((els) => els.map((el) => ({
          value: el.getAttribute("data-value") ?? "",
          selected: el.classList.contains("ring-1"),
        })));
        assert.ok(states.length >= 2, "the specimen renders several swatches");
        const target = states.find((state) =>
          state.value.length > 0 && !state.selected);
        assert.ok(target !== undefined, "an unselected swatch is available");
        const swatch = page.locator(
          `theme-picker-swatches [role='option'][data-value='${target.value}']`,
        );
        await swatch.click();
        assert.equal(
          await swatch.evaluate((el) => el.classList.contains("ring-1")),
          true,
          "the clicked swatch carries the selected ring",
        );
      });

      // --------------------------------------------------------------
      // tooltip: a native popover on the platform tier. Hover opens on
      // a clock, focus opens at once, Escape dismisses.
      // --------------------------------------------------------------
      await step("tooltip: the tip names its content and starts closed", async () => {
        await openComponent(page, PORT, "tooltip", "tooltip-basic");
        const trigger = page.locator("tooltip-basic button[data-part='trigger']").first();
        const tip = page.locator("tooltip-basic [role='tooltip']").first();
        await trigger.waitFor({ state: "attached", timeout: 5000 });
        assert.equal(await trigger.getAttribute("data-state"), "closed");
        assert.match(await tip.textContent() ?? "", /A plain hint on a short clock/);
        assert.equal(
          await trigger.getAttribute("aria-describedby"),
          await tip.getAttribute("id"),
        );
      });

      await step("tooltip: hover dwell opens the popover and leaving closes it", async () => {
        const trigger = page.locator("tooltip-basic button[data-part='trigger']").first();
        const tip = page.locator("tooltip-basic [role='tooltip']").first();
        await trigger.hover();
        await delay(300);
        assert.equal(await tip.evaluate((el) => el.matches(":popover-open")), true);
        assert.equal(await trigger.getAttribute("data-state"), "open");

        await page.mouse.move(5, 5);
        await delay(250);
        assert.equal(await tip.evaluate((el) => el.matches(":popover-open")), false);
        assert.equal(await trigger.getAttribute("data-state"), "closed");
      });

      await step("tooltip: focus opens immediately and Escape dismisses", async () => {
        const trigger = page.locator("tooltip-basic button[data-part='trigger']").first();
        const tip = page.locator("tooltip-basic [role='tooltip']").first();
        await trigger.focus();
        assert.equal(await tip.evaluate((el) => el.matches(":popover-open")), true);
        assert.equal(await trigger.getAttribute("data-state"), "open");
        await page.keyboard.press("Escape");
        assert.equal(await tip.evaluate((el) => el.matches(":popover-open")), false);
        assert.equal(await trigger.getAttribute("data-state"), "closed");
      });
    },
  ));
