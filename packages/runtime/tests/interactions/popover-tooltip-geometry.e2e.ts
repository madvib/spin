import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "playwright-core";
import { build } from "vite";
import { initProject, writeNewProjectComponent } from "@spinjs/server/project";
import { spin } from "@spinjs/dev/plugin";

const repo = resolve(import.meta.dir, "../../../..");

/**
 * E2E: popover and tooltip geometry in a real browser.
 *
 * The popover is the library's own Sarah Chen profile example and the
 * tooltip is its positioning example, mounted unchanged: the panel must
 * sit a typed gap off the actual trigger, inside the viewport, at its
 * content width under the recipe cap — and the profile's name, role, and
 * details must not all read at one size. The tooltip's four placements
 * keep short text at intrinsic width, and a long-text fixture wraps at
 * its readable cap instead of stretching to the trigger.
 */
test("popover and tooltip panels sit off their triggers at content width", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-overlay-geometry-"));
  let server: Bun.Server<unknown> | undefined;
  let browser: Browser | undefined;
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({ name: "overlay-geometry", type: "module" }),
    );
    await mkdir(join(root, "src"));
    await symlink(join(repo, "node_modules"), join(root, "node_modules"), "dir");
    const initialized = await initProject({
      root,
      name: "brand",
      language: "editorial",
      bundler: "vite",
      prefix: "geom",
    });
    assert.equal(initialized.error, null, initialized.error ?? "");
    // The profile example's icons join the brand's starter set.
    await writeFile(
      join(root, "spin/brand/icons.json"),
      JSON.stringify({
        icons: { mail: "lucide:mail", "map-pin": "lucide:map-pin" },
      }),
    );

    const fromExample = async (path: string, dest: string): Promise<void> => {
      const source = await readFile(join(repo, path), "utf8");
      await writeNewProjectComponent(root, dest, source);
    };
    await fromExample(
      "packages/runtime/src/popover/examples/user.spin",
      "spin/components/popover-user.spin",
    );
    await fromExample(
      "packages/runtime/src/tooltip/examples/positioning.spin",
      "spin/components/tooltip-positioning.spin",
    );
    await writeNewProjectComponent(
      root,
      "spin/components/tooltip-long.spin",
      `<script lang="ts">
import { button } from "@spinjs/runtime/primitives";
import { min, rem, sub, ui, vw } from "@spinjs/runtime";
import { tokens } from "brand-ui/tokens";
import { tooltip } from "@spinjs/runtime";

const ctl = tooltip();
const chip = ui({ textStyle: "caption", backgroundColor: tokens.color.surface_raised, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderRadius: tokens.radius.sm, paddingBlock: tokens.spacing[1], paddingInline: tokens.spacing[2], overflow: "hidden", color: tokens.color.text, width: "max-content" });
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary", size: "sm" }) })}>Hover me</button>

<tooltip {...ctl.Content({ base: \`\${chip} \${ui({ position: "fixed", margin: 0, maxWidth: min(rem(16), sub(vw(100), rem(2))) })}\` })}>
  A considerably longer hint that carries enough words to wrap onto several lines inside its readable cap instead of running on in one wide strip.
</tooltip>
`,
    );
    await writeFile(
      join(root, "src/main.ts"),
      `import "brand-ui/styles.css";
import "brand-ui/components";
import { rem, ui } from "@spinjs/runtime";

document.getElementById("pu-wrap")!.className = ui({ marginBlockStart: rem(7.5), marginInlineStart: rem(8.75) });
document.getElementById("tp-wrap")!.className = ui({ marginBlockStart: rem(11.25), marginInlineStart: rem(20) });
document.getElementById("tl-wrap")!.className = ui({ marginBlockStart: rem(10), marginInlineStart: rem(26.25) });

// The positioning example's mount glue, as the docs gallery wires it:
// the placement buttons call the element's setPlacement command and
// relabel the trigger and tip.
document.querySelectorAll("geom-tooltip-positioning").forEach((host) => {
  const label = host.querySelector("[data-part=trigger]");
  const update = (placement: string) => {
    const el = host as unknown as { setPlacement?(next: string): void };
    el.setPlacement?.(placement);
    host.querySelectorAll("[data-placement-choice]").forEach((btn) => {
      const active = btn.getAttribute("data-placement-choice") === placement;
      btn.setAttribute("data-active", active ? "true" : "false");
    });
    const tip = host.querySelector("[data-part=content]");
    if (tip) tip.textContent = placement;
    if (label) label.textContent = "Hover for " + placement + " placement";
  };
  host.querySelectorAll("[data-placement-choice]").forEach((btn) => {
    btn.addEventListener("click", () => update(btn.getAttribute("data-placement-choice") ?? "bottom"));
  });
  update("bottom");
});
`,
    );
    await writeFile(
      join(root, "index.html"),
      `<!doctype html>
<html lang="en" data-theme="brand" data-mode="light"><body>
<div id="pu-wrap">
  <geom-popover-user id="pu"></geom-popover-user>
</div>
<div id="tp-wrap">
  <geom-tooltip-positioning id="tp"></geom-tooltip-positioning>
</div>
<div id="tl-wrap">
  <geom-tooltip-long id="tl" placement="right"></geom-tooltip-long>
</div>
<script type="module" src="/src/main.ts"></script></body></html>`,
    );
    await build({ root, configFile: false, logLevel: "silent", plugins: [spin.vite()] });

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(request) {
        const pathname = new URL(request.url).pathname;
        const file = Bun.file(join(root, "dist", pathname === "/" ? "index.html" : pathname));
        const contentType = pathname.endsWith(".js")
          ? "text/javascript"
          : pathname.endsWith(".css")
            ? "text/css"
            : "text/html";
        return new Response(file, { headers: { "content-type": contentType } });
      },
    });
    browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const page = await browser.newPage({ viewport: { width: 1000, height: 760 } });
    page.setDefaultTimeout(8000);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.port}/`);

    const near = (actual: number, expected: number, label: string): void => {
      assert.ok(Math.abs(actual - expected) <= 2.5, `${label}: expected ${expected}px ±2.5, got ${actual}px`);
    };

    // Sarah Chen: the panel hangs a gap below the trigger at content
    // width, inside the viewport, with a type hierarchy, and its close
    // button dismisses it.
    const popoverTrigger = page.locator('#pu [aria-label="Sarah Chen\'s profile"]');
    const panel = page.locator('#pu [data-part="content"]');
    await popoverTrigger.click();
    await panel.waitFor({ state: "visible" });
    const triggerBox = await popoverTrigger.boundingBox();
    const panelBox = await panel.boundingBox();
    assert.ok(triggerBox && panelBox, "trigger and panel both lay out");
    near(panelBox.y - (triggerBox.y + triggerBox.height), 8, "popover gap below trigger");
    near(panelBox.x, triggerBox.x, "popover left edge aligns with trigger");
    assert.ok(panelBox.width <= 288, `panel width ${panelBox.width}px exceeds the 18rem cap`);
    assert.ok(panelBox.x >= 0 && panelBox.x + panelBox.width <= 1000, "panel stays inside the viewport");
    const type = await panel.evaluate((el) => {
      const size = (node: Element): number => Number.parseFloat(getComputedStyle(node).fontSize);
      const weight = (node: Element): number => Number.parseInt(getComputedStyle(node).fontWeight, 10);
      const name = [...el.querySelectorAll("strong")].find((n) => n.textContent?.includes("Sarah Chen"))!;
      const role = [...el.querySelectorAll("p")].find((n) => n.textContent?.trim() === "Product Designer")!;
      const email = [...el.querySelectorAll("p")].find((n) => n.textContent?.includes("sarah.chen@example.com"))!;
      return { name: size(name), nameWeight: weight(name), role: size(role), email: size(email) };
    });
    assert.ok(type.name > type.role, `name ${type.name}px must read larger than role ${type.role}px`);
    assert.ok(type.name > type.email, `name ${type.name}px must read larger than details ${type.email}px`);
    assert.ok(type.role < type.email, `role ${type.role}px must read smaller than details ${type.email}px`);
    assert.ok(type.nameWeight >= 600, `name weight ${type.nameWeight} must be emphasized`);
    await page.locator('#pu [aria-label="Close Sarah Chen\'s profile"]').click();
    await panel.waitFor({ state: "hidden" });

    // The tooltip at each placement: a gap off the trigger on the chosen
    // side, short text at intrinsic width, inside the viewport.
    const tipHost = page.locator("#tp");
    const tipTrigger = tipHost.locator('[data-part="trigger"]');
    const tip = tipHost.locator('[data-part="content"]');
    for (const placement of ["top", "bottom", "left", "right"] as const) {
      await tipHost.locator(`[data-placement-choice="${placement}"]`).click();
      await tipTrigger.hover();
      // The measured box is the placement contract: a gap off the chosen
      // side of the trigger, once the tip is actually open.
      await page.waitForFunction((want) => {
        const tipEl = document.querySelector('#tp [data-part="content"]');
        const trigEl = document.querySelector('#tp [data-part="trigger"]');
        if (!tipEl?.matches(":popover-open") || !trigEl) return false;
        const tipRect = tipEl.getBoundingClientRect();
        const trigRect = trigEl.getBoundingClientRect();
        if (tipRect.width === 0 || tipRect.width >= trigRect.width * 0.6) return false;
        if (want === "bottom") return Math.abs(tipRect.top - trigRect.bottom - 8) <= 2.5;
        if (want === "top") return Math.abs(trigRect.top - tipRect.bottom - 8) <= 2.5;
        if (want === "right") return Math.abs(tipRect.left - trigRect.right - 8) <= 2.5;
        return Math.abs(trigRect.left - tipRect.right - 8) <= 2.5;
      }, placement);
      await tip.waitFor({ state: "visible" });
      assert.equal(await tip.getAttribute("data-placement"), placement);
      const tBox = await tipTrigger.boundingBox();
      const tipBox = await tip.boundingBox();
      assert.ok(tBox && tipBox, `${placement}: trigger and tip both lay out`);
      if (placement === "bottom") near(tipBox.y - (tBox.y + tBox.height), 8, "bottom gap");
      if (placement === "top") near(tBox.y - (tipBox.y + tipBox.height), 8, "top gap");
      if (placement === "right") near(tipBox.x - (tBox.x + tBox.width), 8, "right gap");
      if (placement === "left") near(tBox.x - (tipBox.x + tipBox.width), 8, "left gap");
      assert.ok(
        tipBox.width < tBox.width * 0.6,
        `${placement}: tip width ${tipBox.width}px must stay intrinsic, not stretch to the ${tBox.width}px trigger`,
      );
      assert.ok(
        tipBox.x >= 0 && tipBox.y >= 0 && tipBox.x + tipBox.width <= 1000 && tipBox.y + tipBox.height <= 760,
        `${placement}: tip stays inside the viewport`,
      );
      await page.mouse.move(5, 5);
      await tip.waitFor({ state: "hidden" });
    }

    // Long text at the right placement wraps at the readable cap.
    const longTrigger = page.locator('#tl [data-part="trigger"]');
    const longTip = page.locator('#tl [data-part="content"]');
    await longTrigger.hover();
    await page.waitForFunction(() => {
      const tipEl = document.querySelector('#tl [data-part="content"]');
      const trigEl = document.querySelector('#tl [data-part="trigger"]');
      if (!tipEl?.matches(":popover-open") || !trigEl) return false;
      const tipRect = tipEl.getBoundingClientRect();
      const trigRect = trigEl.getBoundingClientRect();
      return Math.abs(tipRect.left - trigRect.right - 8) <= 2.5 && tipRect.height >= 44;
    });
    await longTip.waitFor({ state: "visible" });
    const longTBox = await longTrigger.boundingBox();
    const longBox = await longTip.boundingBox();
    assert.ok(longTBox && longBox, "long tip and trigger both lay out");
    near(longBox.x - (longTBox.x + longTBox.width), 8, "long tip right gap");
    assert.ok(longBox.width <= 258, `long tip width ${longBox.width}px exceeds the 16rem wrap cap`);
    assert.ok(longBox.height >= 44, `long tip height ${longBox.height}px must wrap past one line`);
    assert.ok(longBox.x + longBox.width <= 1000, "long tip stays inside the viewport");

    assert.deepEqual(pageErrors, [], "no page errors");
  } finally {
    await browser?.close();
    server?.stop();
    await rm(root, { recursive: true, force: true });
  }
}, 240_000);
