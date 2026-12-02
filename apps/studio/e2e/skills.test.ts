import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { test, withPage } from "./harness.ts";
import { studioUrl } from "./studio.ts";
import { projectRoot } from "./themes.ts";

test("skill installation reports a connection failure and can be retried", async () => {
  await withPage(async (studio) => {
    await studio.goto(`${studioUrl()}/preferences`);
    const page = studio.page;
    const root = await projectRoot(studio);
    assert(root !== "", "the project root was not available");
    const dir = `.spin-e2e-skills-${crypto.randomUUID()}`;
    try {
      const picker = page.locator('studio-select[aria-label="Target skill directory"]');
      await picker.getByRole("combobox").click();
      await picker.getByRole("option", { name: "Custom path…" }).click();
      await page.getByPlaceholder(".windsurf/skills").fill(dir);
      await page.getByRole("checkbox", { name: /Generate project/ }).uncheck();
      await page.context().setOffline(true);
      await page.getByRole("button", { name: "Install / Regenerate" }).click();
      await page
        .getByRole("alert")
        .getByText("Could not install skills. Check the connection and try again.")
        .waitFor({ timeout: 5_000 });
      await page.context().setOffline(false);
      await page.getByRole("button", { name: "Install / Regenerate" }).click();
      await page.getByText(`Installed: ${dir}/spin/SKILL.md`).waitFor();
      const skill = await readFile(join(root, dir, "spin", "SKILL.md"), "utf8");
      assert(skill.includes("# Spin UI authoring"));
    } finally {
      await page.context().setOffline(false);
      await rm(join(root, dir), { recursive: true, force: true });
    }
  });
});
