import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { createInProcessSpinClient } from "@spinjs/dev/api";

export async function exerciseFeedback(page: Page, root: string) {
  const dock = page.getByRole("group", { name: "Spin Studio" });
  const link = page.getByRole("link", { name: "Work with me" }).first();
  const image = await link.screenshot();
  await dock.getByRole("radio", { name: "Annotate" }).click();
  await link.click();
  const panel = page.getByRole("region", { name: "Annotation" });
  const note = "The Work with me link wraps onto its icon at this width.";
  await panel.getByRole("textbox", { name: "Note" }).fill(note);
  const file = panel.getByLabel("Attach screenshot file");
  const preview = panel.getByRole("img", { name: "Attached screenshot preview" });
  await file.setInputFiles({ name: "header.png", mimeType: "image/png", buffer: image });
  await preview.waitFor();
  await panel.getByRole("button", { name: "Remove screenshot" }).click();
  await panel.getByText("Screenshot removed.").waitFor();
  await file.setInputFiles({ name: "link.png", mimeType: "image/png", buffer: image });
  await preview.waitFor();
  await panel.getByRole("button", { name: "Send issue" }).click();
  const confirmation = await panel.getByText(/Saved to inbox as iss_/).innerText();
  // Passing the root re-anchors the shared project root, so a preceding test
  // that mounted another daemon root cannot make this lookup refuse it.
  const { issues } = await createInProcessSpinClient(root).issues.list({ root });
  const item = issues.find((issue) => confirmation.includes(issue.id))!;
  const annotation = item.annotations[0]!;
  assert.equal(annotation.comment, note);
  assert.equal(annotation.route, new URL(page.url()).pathname);
  assert.equal(await page.locator(annotation.selector).innerText(), await link.innerText());
  assert.deepEqual(annotation.viewport, page.viewportSize());
  const stored = readFileSync(join(root, annotation.evidence!.path));
  assert.equal(stored.readUInt32BE(16), image.readUInt32BE(16));
  assert.equal(stored.readUInt32BE(20), image.readUInt32BE(20));
  await panel.getByRole("button", { name: "Close annotation" }).click();
  await dock.getByRole("radio", { name: "Interact", checked: true }).waitFor();
}
