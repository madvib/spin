import { test } from "bun:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { docsConfig } from "../../docs/vite.config.ts";
import { launchBrowser } from "./studio.ts";
import { exerciseSystem } from "./exercise-system.ts";
import { exerciseFeedback } from "./exercise-feedback.ts";

test("inspect the running docs, exercise a fresh mount and return to the same selection", async () => {
  const inbox = await mkdtemp(resolve(tmpdir(), "spin-workbench-"));
  const server = await createServer({
    ...(await docsConfig({ command: "serve", mode: "workbench" }, inbox)),
    configFile: false,
    root: resolve(import.meta.dir, "../../docs"),
    mode: "workbench",
    server: { host: "127.0.0.1", port: 0 },
    logLevel: "error",
  });
  const browser = await launchBrowser();
  try {
    await server.listen();
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    page.setDefaultTimeout(10_000);
    page.on("pageerror", (error) => console.error(error));
    await page.goto(server.resolvedUrls!.local[0]!, { waitUntil: "domcontentloaded" });
    await exerciseSystem(page);
    await exerciseFeedback(page, inbox);
    const control = page.getByRole("combobox", { name: /Package manager/ });
    const inspector = page.getByRole("region", { name: "Inspector" });
    const state = inspector.locator('[aria-current="step"]');
    const tool = page.getByRole("radio", { name: "Inspect" });
    await page.getByRole("radio", { name: "Interact" }).focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await tool.evaluate((node) => node.matches(":focus")), true);
    const before = await control.boundingBox();
    await control.click();
    await page.getByRole("option", { name: "npm", exact: true }).waitFor();
    await control.hover();
    await page.keyboard.press("Alt+Shift+i");
    assert.equal(await inspector.getByText("trigger", { exact: true }).innerText(), "trigger");
    assert.match(await inspector.innerText(), /select\.spin/);
    assert.equal(await state.innerText(), "open");
    assert.equal(await control.getAttribute("aria-expanded"), "true");
    const install = page.locator("#install-pm").locator("..");
    const border = async () => control.evaluate((node) => getComputedStyle(node).borderTopColor);
    const original = await install.evaluate((node) => getComputedStyle(node).borderTopColor);
    const opening = await control.elementHandle();
    assert.ok(opening);
    await inspector.getByRole("button", { name: "Tokens" }).click();
    const tokens = inspector.getByRole("region", { name: "Component tokens" });
    const pageTitle = page.getByRole("heading", { level: 1 }).first();
    const titlePosition = await pageTitle.boundingBox();
    const heading = (await pageTitle.textContent())!.trim();
    await tokens.hover();
    await page.mouse.wheel(0, 340);
    const scrolling = await tokens.elementHandle();
    assert.ok(scrolling);
    await page.waitForFunction((node) => node.scrollTop > 0, scrolling);
    assert.deepEqual(await pageTitle.boundingBox(), titlePosition);
    await inspector
      .getByRole("button", { name: "Open border-color · color.border-strong" })
      .click();
    const evidence = inspector.getByRole("region", { name: "Token details" });
    await evidence.getByRole("button", { name: "Style details" }).click();
    await evidence.getByText("--color-border-strong", { exact: true }).waitFor();
    assert.match(await evidence.innerText(), /index\.tsx:/);
    await evidence.getByRole("button", { name: /Trigger · focused · box-shadow/ }).click();
    await inspector
      .getByRole("button", { name: "Focused box-shadow · color.border-strong" })
      .click();
    await evidence.getByRole("button", { name: "Style details" }).click();
    await evidence.getByText(/box-shadow now/).waitFor();
    const preview = evidence.getByRole("button", { name: "Preview color.primary" });
    await preview.click();
    const primary = await opening.evaluate((node) =>
      getComputedStyle(node).getPropertyValue("--color-primary").trim(),
    );
    const waitForBorder = async (value: string) => {
      await page.waitForFunction(
        ({ node, value }) => {
          const color = (element: Element) => getComputedStyle(element).borderTopColor;
          return (
            node.isConnected &&
            color(node) === value &&
            color(node.closest("docs-select")!.parentElement!) === value
          );
        },
        { node: opening, value },
      );
    };
    const rgb = (hex: string) =>
      `rgb(${hex
        .slice(1)
        .match(/../g)!
        .map((n) => parseInt(n, 16))
        .join(", ")})`;
    await waitForBorder(rgb(primary));
    assert.equal(await state.innerText(), "open");
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    await waitForBorder(original);
    assert.equal(await border(), original);
    assert.equal(await control.getAttribute("aria-expanded"), "true");
    await evidence.getByRole("button", { name: "Choose custom color" }).click();
    await evidence
      .getByRole("group")
      .filter({ has: page.getByRole("slider", { name: "saturation and brightness" }) })
      .click();
    const chosen = await evidence.getByRole("textbox").inputValue();
    await waitForBorder(rgb(chosen));
    assert.equal(await control.getAttribute("aria-expanded"), "true");
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    await waitForBorder(original);
    await preview.click();
    await waitForBorder(rgb(primary));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await control.and(page.locator(":focus")).waitFor();
    assert.equal(await state.innerText(), "focused");
    assert.match(await inspector.innerText(), /LAYER\.ESCAPE/);
    await page.waitForFunction(
      ({ node, color }) => getComputedStyle(node).boxShadow.includes(color),
      { node: opening, color: rgb(primary) },
    );
    assert.equal(await control.innerText(), "bun");
    assert.match(
      await page.getByRole("button", { name: /bun add/ }).innerText(),
      /bun add -d @spinjs\/dev/,
    );
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await control.and(page.locator(":focus")).waitFor();
    assert.equal(await control.innerText(), "npm");
    assert.match(
      await page.getByRole("button", { name: /npm i -D/ }).innerText(),
      /npm i -D @spinjs\/dev/,
    );
    await inspector.getByRole("button", { name: "Isolate" }).click();
    const mount = page.frameLocator('iframe[title="Isolated component"]');
    const isolated = mount.getByRole("combobox", { name: /Package manager/ });
    assert.equal(await isolated.innerText(), "bun");
    const owner = await (await isolated.elementHandle())!.ownerFrame();
    await owner!.waitForFunction(
      (color) =>
        getComputedStyle(document.body)
          .getPropertyValue("--color-border-strong")
          .trim()
          .toLowerCase() === color,
      primary.toLowerCase(),
    );
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    for (const [key, result] of [
      ["Escape", "bun"],
      ["Enter", "npm"],
    ] as const) {
      await isolated.click();
      await mount.getByRole("option", { name: "npm", exact: true }).waitFor();
      assert.equal(await state.innerText(), "open");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press(key);
      await isolated.and(mount.locator(":focus")).waitFor();
      assert.equal(await isolated.innerText(), result);
      assert.equal(await state.innerText(), "focused");
    }
    await page.getByRole("button", { name: "Reset component" }).click();
    await mount.getByRole("combobox", { name: /Package manager.*bun/ }).waitFor();
    const library = page.getByRole("navigation", { name: "Project components" });
    await library.getByRole("button", { name: "docs-toc" }).click();
    assert.equal(
      await inspector.getByRole("combobox", { name: "Outline content" }).inputValue(),
      "page",
    );
    await mount.getByRole("link", { name: heading, exact: true }).click();
    assert.equal(
      await mount.getByRole("link", { name: heading, exact: true }).getAttribute("aria-current"),
      "location",
    );
    await page.getByRole("button", { name: "Back to app" }).click();
    assert.equal(await control.innerText(), "npm");
    assert.deepEqual(await control.boundingBox(), before);
    assert.equal(await install.evaluate((node) => getComputedStyle(node).borderTopColor), original);
    await page.keyboard.press("Alt+Shift+s");
    await control.click();
    assert.equal(await control.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Alt+Shift+s");
    assert.equal(await state.innerText(), "open");
    await page.keyboard.press("Escape");
    assert.equal(await control.innerText(), "npm");
    await tool.click();
    const cue = page.getByRole("status", { name: "Inspect mode" });
    const hint = await cue.boundingBox();
    assert.ok(hint && hint.width < page.viewportSize()!.width / 2);
    await pageTitle.click();
    assert.match(await inspector.innerText(), /h1/);
    assert.ok((await inspector.innerText()).includes(await pageTitle.innerText()));
    const headingSize = await pageTitle.evaluate((node) => getComputedStyle(node).fontSize);
    assert.ok((await inspector.innerText()).includes(headingSize));
    const corner = await inspector.boundingBox();
    assert.ok(corner);
    await tool.click();
    await page.getByRole("link", { name: "Work with me" }).first().click();
    await inspector.getByText("Work with me", { exact: true }).waitFor();
    assert.match(await inspector.innerText(), /Link/);
    await inspector.getByText("Button", { exact: true }).waitFor();
    const linkCorner = await inspector.boundingBox();
    assert.equal(linkCorner?.x, corner.x);
    assert.equal(linkCorner?.y, corner.y);
    const disclosure = inspector.getByRole("button", { name: "Tokens" });
    await disclosure.click();
    assert.equal(await disclosure.getAttribute("aria-expanded"), "true");
    await disclosure.click();
    assert.equal(await disclosure.getAttribute("aria-expanded"), "false");
    await disclosure.click();
    await inspector.getByRole("button", { name: /color · color.text-muted/i }).click();
    await evidence.getByRole("button", { name: "Style details" }).click();
    await evidence.getByText("--color-text-muted", { exact: true }).waitFor();
    await tool.click();
    await control.click();
    assert.equal(await control.getAttribute("aria-expanded"), "false");
    assert.match(await inspector.innerText(), /select\.spin/);
    await inspector.getByRole("button", { name: "open", exact: true }).click();
    assert.equal(await control.getAttribute("aria-expanded"), "true");
    await inspector.getByRole("button", { name: "focused", exact: true }).click();
    await control.and(page.locator(":focus")).waitFor();
    assert.equal(await state.innerText(), "focused");
  } finally {
    await browser.close();
    await server.close();
    await rm(inbox, { recursive: true, force: true });
  }
}, 90_000);
