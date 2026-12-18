import { test } from "bun:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { launchBrowser } from "./studio.ts";

test("an esbuild project opens its own Select without an app route or story", async () => {
  const proc = Bun.spawn([process.execPath, resolve(import.meta.dir, "../tooling/library.ts")], {
    cwd: resolve(import.meta.dir, "../../docs"),
    stdout: "pipe",
    stderr: "inherit",
  });
  const browser = await launchBrowser();
  try {
    const { value, done } = await proc.stdout.getReader().read();
    if (done) throw new Error(`Library host exited before opening: ${await proc.exited}`);
    const url = new TextDecoder().decode(value).trim();
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    await page.goto(url);
    const search = page.getByRole("searchbox", { name: "Find components" });
    let release!: () => void;
    const pending = new Promise<void>((ready) => {
      release = ready;
    });
    await page.route(
      "**/__spin/preview/**",
      async (route) => {
        await pending;
        await route.continue();
      },
      { times: 1 },
    );
    await search.fill("select.spin");
    await search.press("Enter");
    const loading = page.getByRole("status", { name: "Loading component" });
    try {
      assert.match(await loading.innerText(), /docs-select/);
      const bounds = await loading.boundingBox();
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0);
    } finally {
      release();
    }
    const frame = page.frameLocator('iframe[title="Isolated component"]');
    const trigger = frame.getByRole("combobox", { name: /Package manager/ });
    const current = page
      .getByRole("region", { name: "Inspector" })
      .locator('[aria-current="step"]');
    assert.equal(await current.innerText(), "idle");
    const box = await trigger.boundingBox();
    const canvas = await page.locator('iframe[title="Isolated component"]').boundingBox();
    assert.ok(box && canvas);
    assert.ok(Math.abs(box.x + box.width / 2 - (canvas.x + canvas.width / 2)) < 2);
    const changeState = async (name: string) => {
      await page
        .getByRole("region", { name: "Inspector" })
        .getByRole("button", { name, exact: true })
        .click();
      assert.equal(await current.innerText(), name);
    };
    await changeState("focused");
    await trigger.and(frame.locator(":focus")).waitFor();
    await changeState("open");
    await frame.getByRole("option", { name: "pnpm", exact: true }).waitFor();
    await changeState("idle");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    const option = page.getByRole("combobox", { name: "Selected option" });
    await option.selectOption({ label: "npm" });
    assert.equal(await trigger.innerText(), "npm");
    await option.selectOption({ label: "bun" });
    assert.equal(await trigger.innerText(), "bun");
    await trigger.click();
    assert.equal(await current.innerText(), "open");
    const inspector = page.getByRole("region", { name: "Inspector" });
    const components = page.getByRole("navigation", { name: "Project components" });
    const toggle = page.getByRole("button", { name: "Project components", exact: true });
    assert.equal(
      await components.getByRole("button", { name: "docs-select" }).getAttribute("aria-current"),
      "page",
    );
    await toggle.click();
    const expanded = await page.locator('iframe[title="Isolated component"]').boundingBox();
    assert.ok(expanded && expanded.width > canvas.width);
    await toggle.click();
    assert.equal(await current.innerText(), "open");
    await inspector.getByRole("button", { name: "Tokens" }).click();
    const list = inspector.getByRole("region", { name: "Component tokens" });
    await list.hover();
    await page.mouse.wheel(0, 420);
    const scrolling = await list.elementHandle();
    assert.ok(scrolling);
    await page.waitForFunction((node) => node.scrollTop > 0, scrolling);
    await inspector
      .getByRole("button", { name: "Trigger · Open border-color · color.border-strong" })
      .click();
    const hex = inspector.getByRole("textbox", { name: "Token value" });
    const input = inspector.getByRole("spinbutton", { name: "Token amount" });
    const enter = async (value: string) => {
      await hex.fill(value);
      await hex.press("Enter");
    };
    const el = await trigger.elementHandle();
    assert.ok(el);
    const mounted = await el.ownerFrame();
    assert.ok(mounted);
    const border = (rgb: string) =>
      mounted.waitForFunction(({ node, rgb }) => getComputedStyle(node).borderTopColor === rgb, {
        node: el,
        rgb,
      });
    await inspector.getByRole("button", { name: "Choose custom color" }).click();
    const area = inspector
      .getByRole("group")
      .filter({ has: page.getByRole("slider", { name: "saturation and brightness" }) });
    await area.click();
    await mounted.waitForFunction((node) => {
      const channels = getComputedStyle(node).borderTopColor.match(/\d+/g)!.map(Number);
      return Math.abs(Math.max(...channels) - 128) < 4 && Math.abs(Math.min(...channels) - 64) < 4;
    }, el);
    await inspector.getByRole("button", { name: "Enter hex color" }).click();
    await enter("#1863ce");
    await border("rgb(24, 99, 206)");
    assert.equal(await current.innerText(), "open");
    await enter("#a12177");
    await border("rgb(161, 33, 119)");
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    await border("rgb(24, 99, 206)");
    await enter("red; color: transparent");
    assert.match(await inspector.getByRole("alert").innerText(), /hex/i);
    assert.equal(
      await trigger.evaluate((node) => getComputedStyle(node).borderTopColor),
      "rgb(24, 99, 206)",
    );
    await inspector.getByRole("button", { name: "Tokens" }).click();
    await inspector.getByRole("button", { name: /^Trigger · Base height · spacing\./ }).click();
    await inspector.getByRole("combobox", { name: "Token unit" }).selectOption("px");
    await input.fill("48");
    await input.press("Enter");
    await mounted.waitForFunction((node) => getComputedStyle(node).height === "48px", el);
    assert.equal(await current.innerText(), "open");
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    await mounted.waitForFunction(
      ({ node, height }) => node.getBoundingClientRect().height === height,
      { node: el, height: box.height },
    );
    const duration = await el.evaluate((node) => getComputedStyle(node).transitionDuration);
    await inspector.getByRole("button", { name: "Tokens" }).click();
    await inspector.getByRole("button", { name: /^Trigger · Base transition-duration ·/ }).click();
    const slider = inspector.getByRole("slider", { name: "Duration" });
    await slider.press("Home");
    await slider.press("ArrowRight");
    await mounted.waitForFunction(
      (node) => getComputedStyle(node).transitionDuration === "0.01s",
      el,
    );
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    await mounted.waitForFunction((node) => getComputedStyle(node).transitionDuration === "0s", el);
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    await input.fill("540");
    await input.press("Enter");
    await mounted.waitForFunction(
      (node) => getComputedStyle(node).transitionDuration === "0.54s",
      el,
    );
    await inspector.getByRole("button", { name: "Undo token edit" }).click();
    assert.equal(await el.evaluate((node) => getComputedStyle(node).transitionDuration), duration);
    await border("rgb(24, 99, 206)");
    await frame.getByRole("option", { name: "pnpm", exact: true }).click();
    assert.equal(await current.innerText(), "focused");
    assert.equal(await trigger.innerText(), "pnpm");
    await components.getByRole("button", { name: "docs-toc", exact: true }).click();
    const contents = inspector.getByRole("combobox", { name: "Outline content" });
    assert.equal(await contents.inputValue(), "project");
    const section = frame.getByRole("link", { name: "View tabs", exact: true });
    await section.click();
    assert.equal(await section.getAttribute("aria-current"), "location");
    assert.equal(await current.innerText(), "focused");
    await changeState("idle");
    await changeState("focused");
    await section.and(frame.locator(":focus")).waitFor();
    await contents.selectOption("empty");
    await inspector.getByText("No headings supplied by this component.").waitFor();
    await contents.selectOption("project");
    await section.waitFor();
    await components.getByRole("button", { name: "docs-view-tabs", exact: true }).click();
    const code = frame.getByRole("tab", { name: "Code" });
    await changeState("focused");
    await frame.getByRole("tab", { name: "Preview" }).and(frame.locator(":focus")).waitFor();
    await changeState("idle");
    await inspector.getByRole("combobox", { name: "Selected tab" }).selectOption({ label: "Code" });
    assert.equal(await code.getAttribute("aria-selected"), "true");
    await inspector
      .getByRole("combobox", { name: "Selected tab" })
      .selectOption({ label: "Preview" });
    assert.equal(
      await frame.getByRole("tab", { name: "Preview" }).getAttribute("aria-selected"),
      "true",
    );
    await code.click();
    assert.equal(await code.getAttribute("aria-selected"), "true");
    assert.match(await page.getByRole("region", { name: "Inspector" }).innerText(), /TAB\.SELECT/);
    await components.getByRole("searchbox").fill("select");
    await components.getByRole("searchbox").press("Enter");
    assert.equal(await trigger.innerText(), "bun");
    await trigger.click();
    const selection = await trigger.elementHandle();
    assert.ok(selection);
    const project = await selection.ownerFrame();
    assert.ok(project);
    await project.waitForFunction(
      (node) => getComputedStyle(node).borderTopColor === "rgb(24, 99, 206)",
      selection,
    );
    await page.getByRole("button", { name: "Back to library" }).click();
    await search.fill("tabs");
    await search.press("Enter");
    await code.click();
    assert.equal(await code.getAttribute("aria-selected"), "true");
  } finally {
    proc.kill();
    await browser.close();
    await proc.exited;
  }
}, 60_000);
