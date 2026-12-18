import assert from "node:assert/strict";
import type { Page } from "playwright-core";

export async function exerciseSystem(page: Page) {
  const system = page.getByRole("region", { name: "Design system" });
  const button = (name: string) => system.getByRole("button", { name, exact: true });
  await page
    .getByRole("group", { name: "Spin Studio" })
    .getByRole("button", { name: "Design system" })
    .click();
  const search = system.getByRole("searchbox", { name: "Find tokens or primitives" });
  await search.fill("color.text");
  const box = await system.boundingBox();
  const viewport = page.viewportSize()!;
  assert.ok(
    box && box.x > 0 && box.y + box.height <= viewport.height,
    "the system and the app share the viewport",
  );
  const edit = async (token: string, variable: string, next: string, unit?: string) => {
    await button(`Edit ${token}`).click();
    const before = await page.evaluate(
      (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
      variable,
    );
    if (unit) await system.getByRole("combobox", { name: "Token unit" }).selectOption(unit);
    else await button("Enter hex color").click();
    const control = unit
      ? system.getByRole("spinbutton", { name: "Token amount" })
      : system.getByRole("textbox", { name: "Token value" });
    await control.fill(next);
    await control.press("Enter");
    const visible = (value: string) =>
      page.waitForFunction(
        ({ name, value }) =>
          getComputedStyle(document.documentElement).getPropertyValue(name).trim() === value,
        { name: variable, value },
      );
    await visible(next + (unit ?? ""));
    await button("Undo token edit").click();
    await visible(before);
    await button("Back").click();
  };
  await edit("color.text", "--color-text", "#1863ce");
  await button("Typography").click();
  await edit("font.size.md", "--font-size-md", "23", "px");
  await button("Scales").click();
  await edit("spacing.4", "--spacing-4", "29", "px");
  await button("Primitives").click();
  await button("Open card primitive").click();
  await button("header part").click();
  await button("Edit spacing.4").click();
  const detail = system.getByRole("region", { name: "Token detail" });
  await detail.getByText("--spacing-4", { exact: true }).waitFor();
  await button("Back").click();
  assert.equal(await button("header part").getAttribute("aria-expanded"), "true");
  await button("Close design system").click();
}
