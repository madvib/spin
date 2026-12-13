import { test } from "bun:test";
/**
 * E2E: browser interactions for carousel, color-picker, image-cropper,
 * splitter, signature-pad, file-upload and tour. Every route is the live
 * gallery, and every assertion reads the shipped example's own markup.
 */
import { strict as assert } from "node:assert";
import { type Locator, type Page } from "playwright-core";
import { openComponent, runComponentSuite, step } from "../harness.ts";

const PORT = 5264;

/** Trimmed text, so a formatted template never breaks an exact assertion. */
const text = async (locator: Locator): Promise<string> =>
  (await locator.textContent())?.trim() ?? "";

/** Wait for a part's stamped data attribute to reach a known value. */
const waitForAttr = (
  page: Page,
  selector: string,
  attribute: string,
  value: string,
): Promise<unknown> =>
  page.waitForFunction(
    ({ selector: target, attribute: name, value: expected }) =>
      document.querySelector(target)?.getAttribute(name) === expected,
    { selector, attribute, value },
  );

/** Mean luminance of a screenshot, sampled on a canvas in the page. */
const meanLuminance = async (page: Page, shot: string): Promise<number> =>
  page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    if (ctx === null || img.width === 0) return 0;
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
    let total = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      total += (pixels[i] ?? 0) + (pixels[i + 1] ?? 0) + (pixels[i + 2] ?? 0);
    }
    return total / (pixels.length / 4 * 3);
  }, shot);

/** Read a pixel value out of a part's concrete style bag. */
const stylePx = (style: string | null, property: string): number => {
  const match = new RegExp(`(?:^|;)\\s*${property}:\\s*(-?[\\d.]+)px`).exec(
    style ?? "",
  );
  assert.ok(match, `the style carries ${property} (got "${style}")`);
  return Number(match[1]);
};

test("component interactions batch 4", () =>
  runComponentSuite({
    port: PORT,
    route: "/#/components/component-carousel",
    ready: "carousel-basic",
  }, async ({ page }) => {
    // ---------------------------------------------------------------- carousel
    await step("carousel: the route mounts a region with three slides", async () => {
      const root = page.locator("carousel-basic [data-part='root']").first();
      await root.waitFor({ state: "attached" });
      assert.equal(await root.getAttribute("role"), "region");
      const indicators = page.locator("carousel-basic [data-part='indicator']");
      assert.equal(await indicators.count(), 3);
      assert.equal(
        await text(page.locator("carousel-basic [data-part='progress-text']").first()),
        "1 / 3",
      );
      assert.equal(await indicators.nth(0).getAttribute("data-current"), "");
    });

    await step("carousel: next and previous move the current page", async () => {
      const progress = page.locator("carousel-basic [data-part='progress-text']").first();
      const next = page.locator("carousel-basic [data-part='next-trigger']").first();
      const prev = page.locator("carousel-basic [data-part='prev-trigger']").first();
      await next.waitFor({ state: "attached" });

      await next.click();
      assert.equal(await text(progress), "2 / 3");
      assert.equal(
        await page.locator("carousel-basic [data-part='indicator'][data-current]")
          .getAttribute("data-index"),
        "1",
      );

      await prev.click();
      assert.equal(await text(progress), "1 / 3");
      assert.equal(
        await page.locator("carousel-basic [data-part='indicator'][data-current]")
          .getAttribute("data-index"),
        "0",
      );
    });

    await step("carousel: an indicator jumps to its page", async () => {
      const indicators = page.locator("carousel-basic [data-part='indicator']");
      await indicators.nth(2).click();
      assert.equal(
        await text(page.locator("carousel-basic [data-part='progress-text']").first()),
        "3 / 3",
      );
      await waitForAttr(
        page,
        "carousel-basic [data-part='indicator'][data-index='2']",
        "data-current",
        "",
      );
      assert.equal(await indicators.nth(2).getAttribute("data-current"), "");
      assert.equal(
        await page.locator("carousel-basic [data-part='next-trigger']").first().isDisabled(),
        true,
      );
    });

    await step("carousel: the autoplay trigger stops and advances the rotation", async () => {
      await openComponent(page, PORT, "carousel", "carousel-autoplay");
      const root = page.locator("carousel-autoplay [data-part='root']").first();
      const trigger = page.locator("carousel-autoplay [data-part='autoplay-trigger']").first();
      const progress = page.locator("carousel-autoplay [data-part='progress-text']").first();
      await trigger.waitFor({ state: "attached" });
      assert.equal(await root.getAttribute("data-state"), "playing");
      assert.equal(await trigger.getAttribute("aria-pressed"), "true");

      // A pointer press bubbles POINTER.DOWN to the root, which parks the
      // machine in idle before the click lands; the click then starts the
      // clock again. Keyboard activation carries the real STOP/START.
      await trigger.focus();
      await page.keyboard.press("Enter");
      await waitForAttr(page, "carousel-autoplay [data-part='root']", "data-state", "idle");
      assert.equal(await root.getAttribute("data-state"), "idle");
      assert.equal(await trigger.getAttribute("aria-pressed"), "false");
      assert.equal(await trigger.getAttribute("aria-label"), "Start slide rotation");

      const start = await text(progress);
      assert.match(start, /^\d+ \/ \d+$/);
      const [fromText, pagesText] = start.split("/").map((part) => Number(part.trim()));
      const expected = `${(fromText % pagesText) + 1} / ${pagesText}`;
      await trigger.focus();
      await waitForAttr(page, "carousel-autoplay [data-part='autoplay-trigger']", "data-focus", "");
      await page.keyboard.press("Enter");
      await waitForAttr(page, "carousel-autoplay [data-part='root']", "data-state", "playing");
      assert.equal(await root.getAttribute("data-state"), "playing");
      await page.waitForFunction(
        ({ selector, expected: nextText }) =>
          document.querySelector(selector)?.textContent?.trim() === nextText,
        {
          selector: "carousel-autoplay [data-part='progress-text']",
          expected,
        },
        { timeout: 10_000 },
      );
      assert.equal(await text(progress), expected);
    });

    // ------------------------------------------------------------ color-picker
    await step("color-picker: the seeded color is announced before opening", async () => {
      await openComponent(page, PORT, "color-picker", "color-picker-basic");
      const trigger = page.locator("color-picker-basic [data-part='trigger']").first();
      await trigger.waitFor({ state: "attached" });
      assert.equal(await trigger.getAttribute("aria-expanded"), "false");
      assert.match(
        await trigger.getAttribute("aria-label") ?? "",
        /^select color\. current color is #3b82f6$/i,
      );
      assert.equal(
        (await text(page.locator("color-picker-basic [data-part='value-text']").first()))
          .toLowerCase(),
        "#3b82f6",
      );
      assert.equal(
        await page.locator("color-picker-basic [data-part='content']").first()
          .getAttribute("data-state"),
        "closed",
      );
    });

    await step("color-picker: opening exposes the channel thumbs", async () => {
      const trigger = page.locator("color-picker-basic [data-part='trigger']").first();
      await trigger.click();
      assert.equal(await trigger.getAttribute("aria-expanded"), "true");
      assert.equal(
        await page.locator("color-picker-basic [data-part='content']").first()
          .getAttribute("data-state"),
        "open",
      );
      const hue = page.locator(
        "color-picker-basic [data-part='thumb'][data-channel='hue']",
      ).first();
      await hue.waitFor({ state: "attached" });
      assert.equal(await hue.getAttribute("aria-label"), "hue");
      assert.equal(await hue.getAttribute("role"), "slider");
    });

    await step("color-picker: ArrowRight steps the hue channel", async () => {
      const hue = page.locator(
        "color-picker-basic [data-part='thumb'][data-channel='hue']",
      ).first();
      await hue.focus();
      const before = Number(await hue.getAttribute("aria-valuenow"));
      await page.keyboard.press("ArrowRight");
      const after = Number(await hue.getAttribute("aria-valuenow"));
      assert.ok(after > before, `the hue advanced (${before} -> ${after})`);
      assert.match(
        await text(page.locator("color-picker-basic [data-part='value-text']").first()),
        /^#[0-9a-f]{6}$/i,
      );
    });

    await step("color-picker: typing a hex commits the value", async () => {
      const input = page.locator(
        "color-picker-basic [data-part='channel-input'][data-channel='hex']",
      ).first();
      await input.fill("#ff0000");
      await input.press("Enter");
      assert.equal(
        (await text(page.locator("color-picker-basic [data-part='value-text']").first()))
          .toLowerCase(),
        "#ff0000",
      );
      assert.match(
        await page.locator("color-picker-basic [data-part='trigger']").first()
          .getAttribute("aria-label") ?? "",
        /#ff0000/i,
      );
    });

    await step("color-picker: an inline swatch commits its color", async () => {
      await openComponent(page, PORT, "color-picker", "color-picker-with-presets");
      const swatch = page.locator(
        "color-picker-with-presets [data-part='swatch'][data-value='#ef4444']",
      ).first();
      const value = page.locator("color-picker-with-presets [data-part='value-text']").first();
      await swatch.waitFor({ state: "attached" });
      assert.equal((await text(value)).toLowerCase(), "#3b82f6");
      await swatch.click();
      assert.equal(await swatch.getAttribute("data-checked"), "");
      assert.equal((await text(value)).toLowerCase(), "#ef4444");
    });

    // ----------------------------------------------------------- image-cropper
    await step("image-cropper: measurement exposes a 2D selection", async () => {
      await openComponent(page, PORT, "image-cropper", "image-cropper-basic");
      const root = page.locator("image-cropper-basic [data-part='root']").first();
      const viewport = page.locator("image-cropper-basic [data-part='viewport']").first();
      const selection = page.locator("image-cropper-basic [data-part='selection']").first();
      await selection.waitFor({ state: "attached" });
      await waitForAttr(page, "image-cropper-basic [data-part='viewport']", "data-measured", "");
      assert.equal(await root.getAttribute("role"), "group");
      assert.equal(await selection.getAttribute("role"), "slider");
      assert.match(
        await selection.getAttribute("aria-valuetext") ?? "",
        /Position X \d+px, Y \d+px\. Size \d+px by \d+px\./,
      );
      assert.equal(
        await page.locator(
          "image-cropper-basic [data-part='handle'][data-position='se']",
        ).count(),
        1,
      );
    });

    await step("image-cropper: keyboard nudge moves the crop", async () => {
      const selection = page.locator("image-cropper-basic [data-part='selection']").first();
      const before = await selection.getAttribute("aria-valuetext");
      const positionOf = (text: string | null): readonly [number, number] => {
        const match = /Position X (-?\d+)px, Y (-?\d+)px/.exec(text ?? "");
        assert.ok(match, "the selection reports its position");
        return [Number(match[1]), Number(match[2])];
      };
      const [beforeX, beforeY] = positionOf(before);
      await selection.focus();
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(
        ({ selector, previous }) =>
          document.querySelector(selector)?.getAttribute("aria-valuetext") !==
          previous,
        {
          selector: "image-cropper-basic [data-part='selection']",
          previous: before,
        },
        { timeout: 5000 },
      );
      const [afterX, afterY] = positionOf(
        await selection.getAttribute("aria-valuetext"),
      );
      assert.ok(
        afterX < beforeX || afterY < beforeY,
        "the keyboard nudge moves the crop position",
      );
    });

    await step("image-cropper: a pointer drag moves the crop", async () => {
      const selection = page.locator(
        "main image-cropper-basic [data-part='selection']",
      ).first();
      await selection.waitFor({ state: "attached" });
      const positionOf = (readout: string | null): readonly [number, number] => {
        const match = /Position X (-?\d+)px, Y (-?\d+)px/.exec(readout ?? "");
        assert.ok(match, "the selection reports its position");
        return [Number(match[1]), Number(match[2])];
      };
      const before = await selection.getAttribute("aria-valuetext");
      const [beforeX, beforeY] = positionOf(before);
      const box = await selection.boundingBox();
      assert.ok(box, "the selection has a box to drag");
      // The center is well clear of the eight edge/corner resize handles.
      const centerX = box.x + box.width / 2;
      const centerY = box.y + box.height / 2;

      // The default crop fills ~80% of the viewport, leaving only ~12px
      // above it, so -40/-12 is a bounded inward delta on both axes:
      // the drag cannot clamp at the viewport edge.
      await page.mouse.move(centerX, centerY);
      await page.mouse.down();
      await page.mouse.move(centerX - 40, centerY - 12, { steps: 8 });
      await page.waitForFunction(
        ({ selector, previous }) =>
          document.querySelector(selector)?.getAttribute("aria-valuetext") !==
          previous,
        {
          selector: "main image-cropper-basic [data-part='selection']",
          previous: before,
        },
        { timeout: 5000 },
      );
      await page.mouse.up();

      const [afterX, afterY] = positionOf(
        await selection.getAttribute("aria-valuetext"),
      );
      assert.ok(
        afterX < beforeX && afterY < beforeY,
        `the pointer drag moves the crop inward (${beforeX}, ${beforeY}) -> (${afterX}, ${afterY})`,
      );
    });

    await step("image-cropper: the corner grip resizes both axes", async () => {
      const selection = page.locator("image-cropper-basic [data-part='selection']").first();
      const handle = page.locator("image-cropper-basic [data-part='handle'][data-position='se']");
      await handle.scrollIntoViewIfNeeded();
      assert.equal(await handle.evaluate((node) => getComputedStyle(node).cursor), "nwse-resize");
      const handleBox = await handle.boundingBox();
      const before = await selection.boundingBox();
      assert.ok(before !== null && handleBox !== null);
      const x = handleBox.x + handleBox.width / 2;
      const y = handleBox.y + handleBox.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 32, y - 24, { steps: 4 });
      await page.mouse.up();
      const after = await selection.boundingBox();
      assert.ok(after !== null && after.width < before.width && after.height < before.height);
    });

    await step("image-cropper: the selection zooms from the keyboard", async () => {
      const root = page.locator("image-cropper-basic [data-part='root']").first();
      const selection = page.locator("image-cropper-basic [data-part='selection']").first();
      assert.match(await root.getAttribute("aria-description") ?? "", /1\.00x zoom/);
      await selection.focus();
      await page.keyboard.press("+");
      await page.waitForFunction(
        () =>
          (document
            .querySelector("image-cropper-basic [data-part='root']")
            ?.getAttribute("aria-description") ?? "").includes("1.10x zoom"),
        null,
        { timeout: 3000 },
      );
      assert.match(await root.getAttribute("aria-description") ?? "", /1\.10x zoom/);
    });

    // ---------------------------------------------------------------- splitter
    await step("splitter: three panels and two separators are laid out", async () => {
      await openComponent(page, PORT, "splitter", "splitter-basic");
      const panels = page.locator("splitter-basic [data-type='panel']");
      const handles = page.locator("splitter-basic [role='separator']");
      await panels.first().waitFor({ state: "attached" });
      assert.equal(await panels.count(), 3);
      assert.equal(await handles.count(), 2);
      assert.equal(await handles.nth(0).getAttribute("aria-valuenow"), "30");
      assert.equal(await handles.nth(1).getAttribute("aria-valuenow"), "50");
      assert.equal(await handles.nth(0).getAttribute("aria-orientation"), "horizontal");
    });

    await step("splitter: dragging a handle redistributes the panels", async () => {
      const handle = page.locator("splitter-basic [role='separator']").first();
      const box = await handle.boundingBox();
      assert.ok(box);
      const before = Number(await handle.getAttribute("aria-valuenow"));
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y, { steps: 8 });
      await page.mouse.up();
      await page.waitForFunction(
        ({ selector, previous }) =>
          Number(document.querySelector(selector)?.getAttribute("aria-valuenow")) >
          previous,
        { selector: "splitter-basic [role='separator']", previous: before },
        { timeout: 3000 },
      );
      assert.ok(Number(await handle.getAttribute("aria-valuenow")) > before);
    });

    await step("splitter: ArrowRight nudges the focused separator", async () => {
      const handle = page.locator("splitter-basic [role='separator']").first();
      await handle.focus();
      const before = Number(await handle.getAttribute("aria-valuenow"));
      await page.keyboard.press("ArrowRight");
      const after = Number(await handle.getAttribute("aria-valuenow"));
      assert.equal(after, before + 1);
    });

    await step("splitter: Home and End collapse and re-expand the pane", async () => {
      const handle = page.locator("splitter-basic [role='separator']").first();
      await handle.focus();
      await page.keyboard.press("Home");
      await waitForAttr(page, "splitter-basic [role='separator']", "aria-valuenow", "0");
      assert.equal(await handle.getAttribute("aria-valuenow"), "0");
      await page.keyboard.press("End");
      await waitForAttr(page, "splitter-basic [role='separator']", "aria-valuenow", "100");
      assert.equal(await handle.getAttribute("aria-valuenow"), "100");
    });

    // ---------------------------------------------------------- signature-pad
    await step("signature-pad: the empty pad shows its guide", async () => {
      await openComponent(page, PORT, "signature-pad", "signature-pad-basic");
      const control = page.locator("signature-pad-basic [data-part='control']").first();
      const guide = page.locator("signature-pad-basic [data-part='guide']").first();
      await control.waitFor({ state: "attached" });
      assert.equal(await control.getAttribute("role"), "application");
      assert.equal(await control.getAttribute("aria-label"), "signature pad");
      assert.equal(await guide.isVisible(), true);
      assert.equal(await text(guide), "Sign here");
    });

    await step("signature-pad: a pointer stroke commits a path", async () => {
      const control = page.locator("signature-pad-basic [data-part='control']").first();
      const box = await control.boundingBox();
      assert.ok(box);
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.2, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.45, y - 20, { steps: 5 });
      await page.mouse.move(box.x + box.width * 0.7, y + 15, { steps: 5 });
      await page.mouse.up();
      const paths = page.locator("signature-pad-basic [data-part='segmentPath']");
      await paths.first().waitFor({ state: "attached", timeout: 3000 });
      assert.ok((await paths.count()) >= 1);
      assert.match(
        await page.locator("signature-pad-basic [data-part='hidden-input']").inputValue(),
        /^M/,
      );
      const clear = page.locator("signature-pad-basic [data-part='clear-trigger']").first();
      await clear.waitFor({ state: "visible", timeout: 3000 });
      assert.equal(await clear.getAttribute("aria-label"), "Clear signature");
    });

    await step("signature-pad: clear restores the empty guide", async () => {
      const clear = page.locator("signature-pad-basic [data-part='clear-trigger']").first();
      const guide = page.locator("signature-pad-basic [data-part='guide']").first();
      await clear.click();
      assert.equal(
        await page.locator("signature-pad-basic [data-part='hidden-input']").inputValue(),
        "",
      );
      assert.equal(await guide.isVisible(), true);
    });

    // ------------------------------------------------------------- file-upload
    await step("file-upload: the picker filters files by accept", async () => {
      await openComponent(page, PORT, "file-upload", "file-upload-images");
      const names = page.locator("file-upload-images [data-part='name']");
      const dropzone = page.locator("file-upload-images [data-part='dropzone']").first();
      await names.first().waitFor({ state: "attached" });
      assert.equal(
        await page.locator("file-upload-images input[type='file']").getAttribute("accept"),
        "image/*",
      );
      assert.equal(await names.count(), 2);

      const chooserPromise = page.waitForEvent("filechooser");
      await dropzone.click();
      const chooser = await chooserPromise;
      await chooser.setFiles([
        { name: "new-shot.png", mimeType: "image/png", buffer: Buffer.from("png") },
        { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("notes") },
      ]);
      await page.waitForFunction(
        () =>
          document.querySelectorAll("file-upload-images [data-part='name']").length === 1,
        null,
        { timeout: 3000 },
      );
      assert.equal(await names.count(), 1);
      assert.equal(await text(names.first()), "new-shot.png");
    });

    await step("file-upload: a drop enters files and enforces maxFiles", async () => {
      await openComponent(page, PORT, "file-upload", "file-upload-basic");
      const dropzone = page.locator("file-upload-basic [data-part='dropzone']").first();
      const names = page.locator("file-upload-basic [data-part='name']");
      await dropzone.waitFor({ state: "attached" });
      assert.equal(await dropzone.getAttribute("role"), "button");

      const transfer = await page.evaluateHandle(() => new DataTransfer());
      await transfer.evaluate((data) => {
        data.items.add(new File(["a"], "one.txt", { type: "text/plain" }));
        data.items.add(new File(["b"], "two.txt", { type: "text/plain" }));
      });
      await dropzone.dispatchEvent("dragover", { dataTransfer: transfer });
      await waitForAttr(page, "file-upload-basic [data-part='dropzone']", "data-dragging", "");
      assert.equal(await dropzone.getAttribute("data-dragging"), "");
      await dropzone.dispatchEvent("drop", { dataTransfer: transfer });
      await page.waitForFunction(
        () =>
          document.querySelectorAll("file-upload-basic [data-part='name']").length === 2,
        null,
        { timeout: 3000 },
      );
      assert.equal(await names.count(), 2);

      const more = await page.evaluateHandle(() => new DataTransfer());
      await more.evaluate((data) => {
        for (const name of ["three.txt", "four.txt", "five.txt", "six.txt"]) {
          data.items.add(new File([name], name, { type: "text/plain" }));
        }
      });
      await dropzone.dispatchEvent("drop", { dataTransfer: more });
      await page.waitForFunction(
        () =>
          document.querySelectorAll("file-upload-basic [data-part='name']").length === 5,
        null,
        { timeout: 3000 },
      );
      assert.equal(await names.count(), 5);
    });

    await step("file-upload: clear empties the accepted list", async () => {
      const clear = page.locator("file-upload-basic [data-part='clear']").first();
      await clear.waitFor({ state: "visible" });
      assert.equal(await clear.getAttribute("aria-label"), "Clear");
      await clear.click();
      await page.waitForFunction(
        () =>
          document.querySelectorAll("file-upload-basic [data-part='name']").length === 0,
        null,
        { timeout: 3000 },
      );
      assert.equal(await page.locator("file-upload-basic [data-part='name']").count(), 0);
    });

    // -------------------------------------------------------------------- tour
    let targetClosedShot: Buffer | undefined;
    let aboveClosedLum = 0;
    await step("tour: the idle tour waits for its start trigger", async () => {
      await openComponent(page, PORT, "tour", "tour-basic");
      const start = page.locator("tour-basic [data-part='start']").first();
      await start.waitFor({ state: "attached" });
      assert.equal(await start.getAttribute("aria-label"), "Start tour");
      assert.equal(
        await page.locator("tour-basic [data-part='root']").first().getAttribute("data-state"),
        "closed",
      );
      const target = page.locator("#tour-basic-target");
      targetClosedShot = await target.screenshot();
      const box = await target.boundingBox();
      assert.ok(box !== null, "the tour target has a box before the tour");
      const above = await page.screenshot({
        type: "png",
        clip: { x: box.x, y: Math.max(0, box.y - 48), width: box.width, height: 32 },
      });
      aboveClosedLum = await meanLuminance(page, above.toString("base64"));
    });

    let spotlightTop = 0;
    await step("tour: starting resolves the first target and spotlight", async () => {
      await page.locator("tour-basic [data-part='start']").first().click();
      await page.waitForFunction(
        () =>
          document.querySelector("tour-basic [data-part='positioner']")
            ?.getAttribute("data-state") === "active",
        null,
        { timeout: 5000 },
      );
      assert.equal(
        await text(page.locator("tour-basic [data-part='title']").first()),
        "Welcome",
      );
      assert.equal(
        await text(page.locator("tour-basic [data-part='progress']").first()),
        "1 of 3",
      );
      const spotlight = page.locator("tour-basic [data-part='spotlight']").first();
      assert.equal(await spotlight.getAttribute("data-state"), "open");
      spotlightTop = stylePx(await spotlight.getAttribute("style"), "top");
      assert.ok(spotlightTop >= 0);
    });

    await step("tour: the scrim cuts out around the target and dims only outside it", async () => {
      await page.waitForTimeout(400);
      const target = page.locator("#tour-basic-target");
      const targetOpenShot = await target.screenshot();
      assert.ok(targetClosedShot !== undefined, "the closed target was sampled");
      assert.ok(
        targetClosedShot.equals(targetOpenShot),
        "the highlighted target's pixels are unchanged by the open scrim",
      );
      const box = await target.boundingBox();
      assert.ok(box !== null, "the tour target has a box while active");
      const above = await page.screenshot({
        type: "png",
        clip: { x: box.x, y: Math.max(0, box.y - 48), width: box.width, height: 32 },
      });
      const aboveOpenLum = await meanLuminance(page, above.toString("base64"));
      assert.ok(
        aboveOpenLum < aboveClosedLum - 2,
        `the page above the target dims under the scrim (${aboveOpenLum} < ${aboveClosedLum})`,
      );
      const contains = await page.evaluate(() => {
        const targetEl = document.querySelector("#tour-basic-target");
        const ring = document.querySelector("tour-basic [data-part='spotlight']");
        if (!(targetEl instanceof HTMLElement) || !(ring instanceof HTMLElement)) return false;
        const t = targetEl.getBoundingClientRect();
        const s = ring.getBoundingClientRect();
        return s.left <= t.left && s.top <= t.top && s.right >= t.right && s.bottom >= t.bottom;
      });
      assert.ok(contains, "the spotlight ring surrounds the target");
    });

    await step("tour: the ring and popup follow the target across viewport widths", async () => {
      const leftOf = async (selector: string): Promise<number> =>
        page.evaluate((sel) => document.querySelector(sel)?.getBoundingClientRect().left ?? -1, selector);
      const settledOnTarget = (): Promise<unknown> =>
        page.waitForFunction(
          () => {
            const t = document.querySelector("#tour-basic-target")?.getBoundingClientRect();
            const s = document.querySelector("tour-basic [data-part='spotlight']")?.getBoundingClientRect();
            return t !== undefined && s !== undefined && s.left <= t.left + 1 &&
              s.top <= t.top + 1 && s.right >= t.right - 1 && s.bottom >= t.bottom - 1;
          },
          null,
          { timeout: 5000 },
        );
      const beforeTarget = await leftOf("#tour-basic-target");
      const beforePopup = await leftOf("tour-basic [data-part='positioner']");
      await page.setViewportSize({ width: 920, height: 900 });
      await settledOnTarget();
      assert.ok(Math.abs(await leftOf("#tour-basic-target") - beforeTarget) > 24, "the resize moved the target");
      assert.ok(Math.abs(await leftOf("tour-basic [data-part='positioner']") - beforePopup) > 24, "the popup followed the target");
      await page.setViewportSize({ width: 1280, height: 900 });
      await settledOnTarget();
    });

    await step("tour: Next follows the spotlight to the second target", async () => {
      await page.locator("tour-basic [data-part='next']").first().click();
      await page.waitForFunction(
        () =>
          document.querySelector("tour-basic [data-part='progress']")?.textContent?.trim() ===
          "2 of 3",
        null,
        { timeout: 5000 },
      );
      assert.equal(
        await text(page.locator("tour-basic [data-part='title']").first()),
        "Confirm",
      );
      const spotlight = page.locator("tour-basic [data-part='spotlight']").first();
      assert.ok(stylePx(await spotlight.getAttribute("style"), "top") > spotlightTop);
    });

    await step("tour: the last step completes on End tour", async () => {
      const next = page.locator("tour-basic [data-part='next']").first();
      await next.click();
      await page.waitForFunction(
        () =>
          document.querySelector("tour-basic [data-part='progress']")?.textContent?.trim() ===
          "3 of 3",
        null,
        { timeout: 5000 },
      );
      assert.equal(
        await text(page.locator("tour-basic [data-part='title']").first()),
        "Done",
      );
      assert.equal(
        await page.locator("tour-basic [data-part='spotlight']").first().getAttribute("data-state"),
        "closed",
      );
      await page.locator("tour-basic [data-part='dismiss']").first().click();
      await waitForAttr(page, "tour-basic [data-part='root']", "data-state", "closed");
      assert.equal(
        await page.locator("tour-basic [data-part='content']").first().getAttribute("data-state"),
        "closed",
      );
    });

    await step("tour: Skip ends a restarted tour", async () => {
      await page.locator("tour-basic [data-part='start']").first().click();
      await page.waitForFunction(
        () =>
          document.querySelector("tour-basic [data-part='positioner']")
            ?.getAttribute("data-state") === "active",
        null,
        { timeout: 5000 },
      );
      await page.locator("tour-basic [data-part='skip']").first().click();
      await waitForAttr(page, "tour-basic [data-part='root']", "data-state", "closed");
    });

    // -------------------------------------------------------------------- toast
    await step("toast: bottom-center panel hugs its content and closes from its button", async () => {
      await openComponent(page, PORT, "toast", "toast-bottomcenter");
      await page.locator("toast-bottomcenter button", { hasText: "Show toast" }).first().click();
      const panel = page.locator("toast-bottomcenter [data-part='toast']").first();
      await panel.waitFor({ state: "visible", timeout: 5000 });
      assert.ok(
        (await panel.textContent())?.includes("Bottom center") ?? false,
        "the panel shows its title",
      );
      const box = await panel.boundingBox();
      assert.ok(box !== null, "the toast panel has a box");
      assert.ok(box.width <= 420, `the panel hugs its content (width ${box.width})`);
      const center = await page.evaluate(() => window.innerWidth / 2);
      assert.ok(
        Math.abs(box.x + box.width / 2 - center) <= 4,
        `the panel is centered in the viewport (panel center ${box.x + box.width / 2}, viewport center ${center})`,
      );
      const close = page.locator("toast-bottomcenter button[aria-label='Dismiss notification']").first();
      const dismiss = await close.boundingBox();
      assert.ok(dismiss !== null && Math.abs(dismiss.width - dismiss.height) <= 1, "the dismiss target is square");
      await close.click();
      await page.waitForFunction(
        () => document.querySelector("toast-bottomcenter [data-part='toast']") === null ||
          document.querySelector("toast-bottomcenter [data-part='toast']")?.getAttribute("data-state") === "closed",
        null,
        { timeout: 5000 },
      );
      await page.waitForFunction(
        () => document.querySelectorAll("toast-bottomcenter [data-part='toast']").length === 0,
        null,
        { timeout: 5000 },
      );
    });
  }));
