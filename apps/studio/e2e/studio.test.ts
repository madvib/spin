/**
 * Drive a running studio + host app (`APP_URL` via the `?app=` door);
 * read back via the studio's RPC (overlay, app stylesheet, reader document).
 *
 *   bun run e2e
 *   STUDIO_URL=http://localhost:9173 APP_URL=http://localhost:9174 bun run e2e
 */

import assert, { deepStrictEqual } from "node:assert/strict";
import { designLanguages, parseTokens, valuesInMode } from "@spinjs/theme";
import { CHILD_PATHS, ROUTE_PATHS } from "../src/lib/routes.ts";
import { test, withPage, withWatcher } from "./harness.ts";
import {
  appUrl,
  routeTargets,
  studioUrl,
  valueAt,
} from "./studio.ts";
import { seatTheme } from "./themes.ts";
import { renderReady } from "../visual/pages.ts";

test("visual readiness waits for the preview stylesheet", async () => {
  await withPage(async (page) => {
    await page.page.request.post(new URL("/__spin/rpc/overlay/clear", studioUrl()).toString(), {
      data: {},
      failOnStatusCode: true,
    });
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const previewCss = "**/__spin/rpc/preview/css";
    const continuations: Promise<void>[] = [];
    await page.page.route(previewCss, async (route) => {
      const continuation = held.then(() => route.continue());
      continuations.push(continuation);
      await continuation;
    });
    try {
      await page.page.goto(`${studioUrl()}/tokens/style`, {
        waitUntil: "domcontentloaded",
      });
      await page.page.waitForSelector("#app h1");
      const pending = await page.eval(`(${renderReady.toString()})()`);
      assert.equal(
        pending,
        false,
        "a heading without its preview stylesheet is not visually ready",
      );
      release();
      assert.equal(
        await seatTheme(page, "minimal"),
        "seated",
        "minimal never seated for the token assertion",
      );
      assert.equal(
        await page.chooseMode("light"),
        "pressed",
        "light never chose for the token assertion",
      );
      await page.page.waitForFunction(`(${renderReady.toString()})()`, null, {
        timeout: 15_000,
      });
      const primary = await page.eval<string>(
        `(() => {
          const pane = document.querySelector("[data-spin-preview][data-theme][data-mode]");
          return pane ? getComputedStyle(pane).getPropertyValue("--color-primary").trim() : "";
        })()`,
      );
      const parsed = parseTokens(designLanguages.minimal);
      assert(parsed.ok, "the minimal theme parses");
      deepStrictEqual(
        primary,
        valuesInMode(parsed.tree, "light").get("color.primary"),
        "visual readiness means the preview resolves the theme's declared token",
      );
    } finally {
      release();
      await Promise.allSettled(continuations);
      await page.page.unroute(previewCss);
    }
  });
});

test("every route renders", async (t) => {
  await withPage(async (page) => {
    const routes = await routeTargets(page, studioUrl());
    assert(routes.length > 0, "the studio lists no routes");
    const noisy: string[] = [];
    page.page.on("console", (message) => {
      if (message.type() === "error") {
        noisy.push(`console: ${message.text().slice(0, 200)}`);
      }
    });
    page.page.on("response", (response) => {
      if (response.url().includes("__spin/rpc") && response.status() >= 400) {
        noisy.push(`rpc ${response.status()} ${response.url().slice(-80)}`);
      }
    });
    for (const route of routes) {
      await t.step(route, async () => {
        const errors = noisy.length;
        const heading = await page.goto(`${studioUrl()}${route}`);
        const probe = await page.eval<{ text: number; buildError: boolean }>(
          `(() => { const el = document.getElementById("app"); const t = el ? el.innerText : ""; return { text: t.trim().length, buildError: t.indexOf("does not build") > -1 }; })()`,
        );
        const fresh = noisy.slice(errors);
        assert(
          heading !== undefined && heading.trim() !== "" && probe.text > 50 &&
            !probe.buildError,
          `route ${route} renders: h1=${
            heading ?? "none"
          } text=${probe.text} buildError=${probe.buildError} errors=[${fresh.join(" | ")}]`,
        );
        assert(
          fresh.length === 0,
          `route ${route} logged errors: ${fresh.join(" | ")}`,
        );
      });
    }
  });
});

for (const mode of ["Light", "Dark"] as const) {
  const label = mode.toLowerCase() as "light" | "dark";
  test(`the studio is legible in ${label} mode`, async (t) => {
    await withPage(async (page) => {
      await page.goto(`${studioUrl()}/`);
      // Silk serves both modes; the seated default may serve one.
      const seated = await seatTheme(page, "minimal");
      assert(seated === "seated", `minimal never seated: ${seated}`);
      const pressed = await page.chooseMode(label);
      assert(pressed === "pressed", `the ${mode} control is ${pressed}`);
      const failures: string[] = [];
      for (const route of [...ROUTE_PATHS, ...CHILD_PATHS.filter((path) => !path.includes(":"))]) {
        await t.step(route, async () => {
          await page.followRail(route);
          for (const failure of await page.contrastFailures()) {
            failures.push(
              `${route} ${failure.ratio} (need ${failure.need}) ${failure.cls} "${failure.text}"`,
            );
          }
        });
      }
      assert(
        failures.length === 0,
        `${failures.length} failing — ${failures.slice(0, 3).join("  |  ")}`,
      );
    });
  });
}

for (const mode of ["Light", "Dark"] as const) {
  const label = mode.toLowerCase() as "light" | "dark";
  test(`the code view is legible in ${label} mode`, async () => {
    await withPage(async (page) => {
      await page.goto(`${studioUrl()}/`);
      const seated = await seatTheme(page, "minimal");
      assert(seated === "seated", `minimal never seated: ${seated}`);
      const pressed = await page.chooseMode(label);
      await page.followRail("/components");
      await page.followRail("/components/button");
      const shown = await page.toggleCode();
      const failures = shown === "shown" ? await page.contrastFailures() : [];
      assert(
        pressed === "pressed" && shown === "shown" && failures.length === 0,
        shown !== "shown"
          ? `the code toggle is ${shown}`
          : `${failures.length} failing — ${
            failures.slice(0, 2).map((f) =>
              `${f.ratio} (need ${f.need}) ${f.cls}`
            ).join("  |  ")
          }`,
      );
    });
  });
}

/** Every route at the compact floor (480px): no horizontal scroll. */
test("every route fits compact", async (t) => {
  await withPage(async (page) => {
    await page.fitDrawer(480, 900);
    const routes = await routeTargets(page, studioUrl());
    const broken: string[] = [];
    for (const route of routes) {
      await t.step(route, async () => {
        const heading = await page.goto(`${studioUrl()}${route}`);
        const probe = await page.eval<{
          scroll: number;
          client: number;
          text: number;
        }>(
          `(() => { const d = document.documentElement; return { scroll: d.scrollWidth, client: d.clientWidth, text: (document.getElementById("app")?.innerText ?? "").trim().length }; })()`,
        );
        if (
          heading === undefined || heading.trim() === "" || probe.text <= 50
        ) {
          broken.push(`${route} did not render`);
        } else if (probe.scroll > probe.client + 1) {
          broken.push(`${route} ${probe.scroll} wide in ${probe.client}`);
        }
      });
    }
    assert(
      broken.length === 0,
      `${broken.length} failing — ${broken.slice(0, 3).join("  |  ")}`,
    );
  });
});

/** Bar is furniture: window refuses scroll, column takes it, bar top doesn't shift; short routes skipped. */
test("the bar does not scroll with the content", async (t) => {
  await withPage(async (page) => {
    const routes = await routeTargets(page, studioUrl());
    let checked = 0;
    const broken: string[] = [];
    for (const route of routes) {
      await t.step(route, async () => {
        await page.goto(`${studioUrl()}${route}`);
        const probe = await page.eval<{
          windowScroll: number;
          columnScroll: number;
          drift: number;
        }>(
          `(async () => {
            const nav = document.querySelector("#app header");
            if (!nav) return { windowScroll: -1, columnScroll: -1, drift: -1 };
            const top0 = nav.getBoundingClientRect().top;
            const column = [...document.querySelectorAll("#app *")].find((el) => {
              if (nav.contains(el)) return false;
              const s = getComputedStyle(el);
              return (s.overflowY === "auto" || s.overflowY === "scroll") &&
                el.scrollHeight > el.clientHeight + 400;
            });
            // Scroll the column only: window scroll would drag a sticky rail.
            if (column) column.scrollTop = 400;
            await new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r))
            );
            const windowScroller = document.scrollingElement;
            return {
              windowScroll: windowScroller ? windowScroller.scrollTop : -1,
              columnScroll: column ? column.scrollTop : -1,
              drift: Math.abs(nav.getBoundingClientRect().top - top0),
            };
          })()`,
        );
        const moved = Math.max(probe.windowScroll, probe.columnScroll, 0);
        if (moved < 300) return; // A short route cannot say anything.
        checked += 1;
        if (
          probe.windowScroll > 1 || probe.columnScroll < 300 ||
          probe.drift > 1
        ) {
          broken.push(
            `window=${probe.windowScroll} column=${
              Math.round(probe.columnScroll)
            } drift=${Math.round(probe.drift)} at ${route}`,
          );
        }
      });
    }
    assert(
      broken.length === 0 && checked >= 2,
      broken.length === 0
        ? `only ${checked} scrolling routes`
        : `${broken.length} failing — ${broken.slice(0, 3).join("  |  ")}`,
    );
  });
});

test("the registry seats a project theme", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/`);
    const probe = await page.eval<{ buildError: boolean; listed: string[] }>(
      `(async () => {
        const t = document.getElementById("app")?.innerText ?? "";
        const body = await fetch("/__spin/rpc/project/themes/list", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ json: {} }) }).then((r) => r.json());
        return { buildError: t.indexOf("does not build") > -1, listed: (body.json ?? []).map((theme) => theme.name) };
      })()`,
    );
    const seated = await page.editingName();
    assert(
      seated !== "" && probe.listed.includes(seated) && !probe.buildError,
      seated === ""
        ? "no status line"
        : `editing ${seated} of [${probe.listed.join(", ")}]`,
    );
  });
});

test("a studio edit re-themes the app", async () => {
  await withWatcher(async (driver, watcher) => {
    const app = appUrl();
    await watcher.goto(`${app}/`);
    await watcher.clearOverlay(app);
    await watcher.reload();
    const before = await watcher.cssVar("--color-primary");

    await driver.goto(`${studioUrl()}/themes/colors?app=${encodeURIComponent(app)}`);
    await driver.settle(2000);
    const seated = await seatTheme(driver, "minimal");
    assert(seated === "seated", `minimal never seated: ${seated}`);
    const lit = await driver.chooseMode("light");
    assert(lit === "pressed", `light never chose: ${lit}`);
    await driver.settle(1500);
    const edited = await driver.setColor(
      '[id="token-color.primary-light"]',
      "#b91c1c",
    );

    await watcher.settle(3000);
    // Read the theme the dirty set names, not a brought-in name.
    const state = await watcher.overlay(app);
    const name = state.dirty[0] ?? "";
    const published = valueAt(state.themes[name], ["color", "primary"]);
    const after = await watcher.cssVar("--color-primary");

    assert(
      name !== "" && edited === "edited" && published === "#b91c1c" &&
        after === published && after !== before,
      `primary ${before} → ${after}, edit=${edited}, published=${published}, theme=${name}`,
    );

    await watcher.clearOverlay(app);
  });
});

/** Lockstep: dragging spacing.1 lands the ratio on siblings, in overlay and app stylesheet. */
test("one step dragged lands the whole scale", async () => {
  await withWatcher(async (driver, watcher) => {
    const app = appUrl();
    await watcher.goto(`${app}/`);
    await watcher.clearOverlay(app);
    await watcher.reload();
    const before = await watcher.cssVar("--spacing-2");

    await driver.goto(`${studioUrl()}/themes/spacing?app=${encodeURIComponent(app)}`);
    await driver.settle(2000);
    const seatedScale = await seatTheme(driver, "minimal");
    assert(seatedScale === "seated", `minimal never seated: ${seatedScale}`);
    const litScale = await driver.chooseMode("light");
    assert(litScale === "pressed", `light never chose: ${litScale}`);
    await driver.settle(1500);
    await driver.selectStep("spacing.1");
    const driven = await driver.dragRange("spacing.1", "1", { linked: true });
    await watcher.settle(3000);
    const state = await watcher.overlay(app);
    const name = state.dirty[0] ?? "";
    const published = valueAt(state.themes[name], ["spacing", "2"]);
    const after = await watcher.cssVar("--spacing-2");

    assert(
      driven.startsWith("dragged") && published !== null && after === published &&
        after !== before,
      `spacing.1 → 1rem drove spacing.2 ${before} → ${after}, published=${published}, theme=${name}`,
    );

    await watcher.clearOverlay(app);
  });
});

/** Save writes to disk and empties the dirty set; checkout restored byte-for-byte after. */
test("save clears the dirty set", async () => {
  await withPage(async (page) => {
    // Clear before the editor seats (store reads overlay on entry); read the save target on the overview first.
    await page.goto(`${studioUrl()}/`);
    const seatedSave = await seatTheme(page, "minimal");
    assert(seatedSave === "seated", `minimal never seated: ${seatedSave}`);
    const theme = await page.editingName();
    assert(theme !== "", "no status line names the theme a save would write");
    await page.eval(
      `(async () => {
        const rpc = (proc, input) => fetch("/__spin/rpc" + proc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ json: input }) }).then((x) => x.json()).then((b) => b.json);
        await rpc("/overlay/clear", {});
        const listed = await rpc("/project/themes/list", {});
        const forked = listed.some((t) => t.name === ${JSON.stringify(theme)} && t.file !== null);
        if (!forked) {
          // Brand themes are read-only: fork by explicit copy.
          await rpc("/project/themes/copy", { from: ${JSON.stringify(theme)}, to: ${JSON.stringify(theme)} });
        }
      })()`,
    );
    await page.reload();
    await page.settle(1200);
    await page.goto(`${studioUrl()}/themes/colors`);

    const flow = await page.eval<{
      edited: string;
      disabledBefore?: boolean;
      disabledAfter?: boolean | null;
      dirty?: string[];
      restored?: boolean;
    }>(
      `(async () => {
        const rpc = (proc, input) => fetch("/__spin/rpc" + proc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ json: input }) }).then((x) => x.json()).then((b) => b.json);
        const theme = ${JSON.stringify(theme)};
        const original = (await rpc("/project/themes/read", { name: theme })).text;
        const restore = async () => {
          await rpc("/project/themes/remove", { name: theme });
          await rpc("/overlay/clear", {});
        };
        const saveButton = () => document.querySelector('[data-testid="save"]');
        const input = document.querySelector('[id="token-color.primary-light"]');
        if (!input) return { edited: "no-input", restored: false };
        input.value = "#b91c1c";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 1200));
        const save = saveButton();
        if (!save) { await restore(); return { edited: "no-save-control", restored: true }; }
        if (save.disabled) { await restore(); return { edited: "disabled-before-save", disabledBefore: true, restored: true }; }
        save.click();
        await new Promise((r) => setTimeout(r, 2000));
        const after = saveButton();
        const state = await rpc("/overlay/get", {});
        await restore();
        return { edited: "edited", disabledBefore: false, disabledAfter: after ? after.disabled : null, dirty: state.dirty, restored: true };
      })()`,
    );
    assert(
      flow.edited === "edited" && flow.disabledBefore === false &&
        flow.disabledAfter === true && flow.dirty?.length === 0 &&
        flow.restored === true,
      JSON.stringify(flow),
    );
  });
});

/** Theme life: copy-create, picker-seat, card-delete; pre-delete the copy so a dead run can't fail the next. */
test("a theme is created, seated, and deleted from the registry", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/`);
    const before = await page.editingName();
    assert(before !== "", "no status line seated a theme to return to");

    const created: string = await page.eval(
      `(async () => {
        const rpc = (proc, input) => fetch("/__spin/rpc" + proc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ json: input }) }).then((x) => x.json()).then((b) => b.json);
        const names = () => rpc("/project/themes/list", {}).then((themes) => themes.map((theme) => theme.name));
        const NAME = "e2e-copy";
        if ((await names()).indexOf(NAME) > -1) {
          await rpc("/project/themes/remove", { name: NAME });
        }
        // No new-theme dialog: creation rides copy RPC (init/wizard own brands/palettes).
        const copied = await rpc("/project/themes/copy", { from: "minimal", to: NAME });
        if (copied.error !== null && copied.error !== undefined) return "copy-refused";
        return "created";
      })()`,
    );
    assert(created === "created", `the copy never landed: ${created}`);
    // The picker's list is fetched once per session: reload so the copy is offered.
    await page.goto(`${studioUrl()}/brand`);
    await page.settle(2500);

    const flow = await page.eval<{
      listed: boolean;
      carded: boolean;
      offered: boolean;
      seated: boolean;
      removed: string;
      stillListed: boolean;
      stale: boolean;
      restored: boolean;
    }>(
      `(async () => {
        const rpc = (proc, input) => fetch("/__spin/rpc" + proc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ json: input }) }).then((x) => x.json()).then((b) => b.json);
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const names = () => rpc("/project/themes/list", {}).then((themes) => themes.map((theme) => theme.name));
        const NAME = "e2e-copy";
        const REST = ${JSON.stringify(before)};
        const miss = () => ({ listed: false, carded: false, offered: false, seated: false, removed: "not-reached", stillListed: true, stale: false, restored: false });

        const listed = (await names()).indexOf(NAME) > -1;
        const carded = [...document.querySelectorAll("article button")].some((b) => b.textContent.trim() === NAME);
        const openPanel = async () => {
          const button = document.querySelector('[data-testid="theme-picker"]');
          const list = document.querySelector('[data-testid="theme-list"]');
          if (!button || !list) return false;
          if (list.getBoundingClientRect().height === 0) {
            button.click();
            await wait(300);
          }
          return true;
        };
        const row = (name) =>
          document.querySelector('[role="option"][data-theme-option="' + name + '"], [role="option"][data-value="' + name + '"], [role="option"][data-theme="' + name + '"]');
        await openPanel();
        const offered = row(NAME) !== null;
        const nameRow = row(NAME);
        if (nameRow) nameRow.click();
        await wait(600);
        const seated = ((document.querySelector('[data-testid="seat-badge"]')?.textContent ?? "").trim() === NAME) || ((document.querySelector('[data-testid="seat-badge"]')?.textContent ?? "").trim().endsWith(" · " + NAME));

        // Away from the copy: its card has no delete while it's being edited.
        await openPanel();
        const rest = row(REST);
        if (rest) rest.click();
        await wait(600);

        const card = [...document.querySelectorAll('article[data-testid="theme-card"]')].find((c) => [...c.querySelectorAll("button")].some((b) => b.textContent.trim() === NAME));
        const menu = card ? card.querySelector("studio-theme-menu") : null;
        const trigger = menu ? menu.querySelector("button") : null;
        if (!trigger) return { listed, carded, offered, seated, removed: "no-delete-button", stillListed: true, stale: false, restored: false };
        trigger.click();
        await wait(400);
        const remove = [...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"]')].find((b) => (b.textContent ?? "").trim() === "Delete");
        if (!remove) return { listed, carded, offered, seated, removed: "no-delete-button", stillListed: true, stale: false, restored: false };
        remove.click();
        await wait(400);
        const confirm = [...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"]')].find((b) => (b.textContent ?? "").trim() === "Confirm delete?");
        if (!confirm) return { listed, carded, offered, seated, removed: "no-delete-confirm", stillListed: true, stale: false, restored: false };
        confirm.click();
        await wait(1800);

        const stillListed = (await names()).indexOf(NAME) > -1;
        await openPanel();
        const stale = row(NAME) !== null;
        const restored = ((document.querySelector('[data-testid="seat-badge"]')?.textContent ?? "").trim() === REST) || ((document.querySelector('[data-testid="seat-badge"]')?.textContent ?? "").trim().endsWith(" · " + REST));
        return { listed, carded, offered, seated, removed: "removed", stillListed, stale, restored };
      })()`,
    );

    assert(
      flow.listed && flow.carded &&
        flow.offered &&
        flow.seated && flow.removed === "removed" && !flow.stillListed &&
        !flow.stale && flow.restored,
      `listed=${flow.listed} card=${flow.carded} picker=${flow.offered} seated=${flow.seated} delete=${flow.removed} gone=${!flow
        .stillListed} picker-cleared=${!flow.stale} restored=${flow.restored} (seated ${before})`,
    );
  });
});

/** Every editor writes its token (checked in overlay + app computed style); walk rides rail after first route (full load reseats unsaved edits). */
const SWEEP: readonly {
  readonly route: string;
  readonly variable: string;
  readonly path: readonly string[];
  readonly expected: string;
  /** The one colour slot, addressed by its own id: the light one writes `$value`. */
  readonly color?: { readonly control: string; readonly value: string };
  readonly drag?: string;
  /** A ramp draws every step but edits one, so the row is picked first. */
  readonly step?: string;
}[] = [
  {
    route: "/themes/colors",
    variable: "--color-primary",
    path: ["color", "primary"],
    expected: "#b91c1c",
    color: { control: '[id="token-color.primary-light"]', value: "#b91c1c" },
  },
  {
    route: "/themes/spacing",
    variable: "--spacing-4",
    path: ["spacing", "4"],
    expected: "1rem",
    // Inside the ladder (0.75, 1.25): the scales gate refuses a step that
    // climbs past its neighbour, so the walk stays between them.
    drag: "1.1",
    step: "spacing.4",
  },
  {
    route: "/themes/type/ramps",
    variable: "--font-weight-medium",
    path: ["font", "weight", "medium"],
    expected: "600",
    drag: "600",
  },
  {
    route: "/themes/motion",
    variable: "--motion-duration-base",
    path: ["motion", "duration", "base"],
    expected: "600ms",
    drag: "600",
  },
  {
    route: "/themes/style",
    variable: "--radius-md",
    path: ["radius", "md"],
    expected: "0.5rem",
    // Inside the ladder (0.25, 0.875): past lg the radius descends, and
    // the gate refuses a ladder with no shape.
    drag: "0.7",
  },
];

test("every editor writes the token it names, and the app renders it", async (t) => {
  await withWatcher(async (driver, watcher) => {
    const app = appUrl();
    await watcher.goto(`${app}/`);
    await watcher.clearOverlay(app);
    await watcher.reload();

    const misses: string[] = [];
    for (const [index, edit] of SWEEP.entries()) {
      await t.step(`${edit.route} ${edit.path.join(".")}`, async () => {
        if (index === 0) {
          await driver.goto(
            `${studioUrl()}${edit.route}?app=${encodeURIComponent(app)}`,
          );
          await driver.settle(2000);
          const seatedSweep = await seatTheme(driver, "minimal");
          assert(seatedSweep === "seated", `minimal never seated: ${seatedSweep}`);
          const litSweep = await driver.chooseMode("light");
          assert(litSweep === "pressed", `light never chose: ${litSweep}`);
          await driver.settle(1500);
        } else {
          await driver.followRail(edit.route);
        }
        let driven = "no-control";
        let snapped: number | undefined;
        if (edit.color !== undefined) {
          driven = await driver.setColor(edit.color.control, edit.color.value);
        }
        if (edit.drag !== undefined) {
          if (edit.step !== undefined) await driver.selectStep(edit.step);
          const result = await driver.dragRange(edit.path.join("."), edit.drag);
          if (result.startsWith("dragged:")) {
            driven = "dragged";
            snapped = Number(result.slice("dragged:".length));
          } else {
            driven = result;
          }
          (edit as { snapped?: number }).snapped = snapped;
        }
        if (driven !== "edited" && driven !== "dragged") {
          misses.push(`${edit.path.join(".")}: ${driven}`);
        }
      });
    }
    await watcher.settle(3500);
    const state = await watcher.overlay(app);
    const theme = state.dirty[0] ?? "";
    if (theme === "") misses.push("the overlay names no edited theme");
    for (const edit of SWEEP) {
      const published = valueAt(state.themes[theme], edit.path);
      const rendered = await watcher.cssVar(edit.variable);
      // A drag lands on the track's grid (min + k·step): the snapped
      // number plus the token's unit is the expectation, not the
      // decimal the walk named.
      const snapped = (edit as { snapped?: number }).snapped;
      const unit = edit.expected.replace(/^[0-9.]+/, "");
      const wanted = edit.drag !== undefined && snapped !== undefined
        ? `${snapped}${unit}`
        : edit.expected;
      if (published !== wanted || rendered !== published) {
        misses.push(
          `${
            edit.path.join(".")
          }: published=${published} rendered=${rendered} wanted=${wanted}`,
        );
      }
    }

    assert(misses.length === 0, misses.join("  |  "));

    await watcher.clearOverlay(app);
    await watcher.reload();
  });
});

/** Motion commit keeps page standing: rows keyed by token path update bindings in place. */
test("a motion commit survives navigation", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/themes/motion`);
    const committed = await page.eval<string>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        let track = null;
        for (let i = 0; i < 100 && !track; i++) {
          track = document.querySelector('input[type="range"][aria-label="motion.duration.fast"]');
          if (!track) await wait(100);
        }
        if (!track) return "no-track";
        track.value = "100";
        track.dispatchEvent(new Event("input", { bubbles: true }));
        track.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise((r) => setTimeout(r, 1200));
        return document.querySelector("#app h1")?.textContent === "Motion" ? "held" : "crashed";
      })()`,
    );
    assert(committed === "held", `the commit left the page ${committed}`);
    await page.followRail("/themes/style");
    const heading = await page.eval<string | null>(
      `document.querySelector("#app h1")?.textContent ?? null`,
    );
    assert(heading === "Style", `after a motion commit the rail lands on ${heading}`);
  });
});

/** Dark slot writes `$modes.dark` only; app dark stylesheet renders the override. */
test("the dark slot writes $modes.dark and the app renders it", async () => {
  await withWatcher(async (driver, watcher) => {
    const app = appUrl();
    await watcher.goto(`${app}/`);
    await watcher.clearOverlay(app);
    await watcher.reload();
    const base = await watcher.cssVar("--color-primary");

    await driver.goto(`${studioUrl()}/?app=${encodeURIComponent(app)}`);
    await driver.settle(2000);
    const seatedDark = await seatTheme(driver, "minimal");
    assert(seatedDark === "seated", `minimal never seated: ${seatedDark}`);
    await driver.settle(1500);
    const flipped = await driver.chooseMode("dark");
    await driver.followRail("/themes/colors");
    const edited = await driver.setColor(
      '[id="token-color.primary-dark"]',
      "#b91c1c",
    );
    await watcher.settle(3000);

    const state = await watcher.overlay(app);
    const name = state.dirty[0] ?? "";
    const baseValue = valueAt(state.themes[name], ["color", "primary"]);
    const darkValue = valueAt(state.themes[name], ["color", "primary"], "dark");

    const toggled = await watcher.eval<string>(
      `(() => { const t = document.querySelector("[data-theme]"); if (!t) return "no-theme-element"; t.setAttribute("data-mode", "dark"); return "dark"; })()`,
    );
    await watcher.settle(400);
    const shownDark = await watcher.cssVar("--color-primary");

    assert(
      name !== "" && flipped === "pressed" && edited === "edited" &&
        baseValue === base && darkValue === "#b91c1c" && toggled === "dark" &&
        shownDark === "#b91c1c",
      `$value=${baseValue} (base ${base}), $modes.dark=${darkValue}, app dark=${shownDark}`,
    );

    await watcher.eval(
      `(() => { const t = document.querySelector("[data-theme]"); if (t) t.removeAttribute("data-mode"); return "restored"; })()`,
    );
    await watcher.clearOverlay(app);
    await watcher.reload();
  });
});

/** Single-mode theme clamps the cycle (light-only in dark, dark-only Console proves it's not always-light). */
test("a theme that declares one mode hides the cycle button", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/brand`);
    const probe = await page.eval<{
      dark: boolean;
      seatedLightOnly: boolean;
      clamped: boolean;
      held: boolean;
      disabled: boolean;
      hidden: boolean;
      cycled: boolean;
      onAnotherRoute: boolean;
      darkOnlyClamped: boolean;
      darkOnlyDisabled: boolean;
      darkOnlyHidden: boolean;
      restored: boolean;
    }>(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const seat = async (name) => {
          const button = document.querySelector('[data-testid="theme-picker"]');
          if (!button) return "no-picker";
          button.click();
          await wait(300);
          const row = document.querySelector('[role="option"][data-theme-option="' + name + '"], [role="option"][data-value="' + name + '"], [role="option"][data-theme="' + name + '"]');
          if (!row) return "not-offered";
          row.click();
          await wait(900);
          return "seated";
        };
        const cycle = async () => {
          const button = document.querySelector('[data-testid="mode-button"]');
          if (!button) return "no-button";
          if (button.disabled) return "disabled";
          button.click();
          await wait(400);
          return "pressed";
        };
        // Pane named by class: panel rows also carry the theme's name.
        const paneMode = (name) => {
          const pane = document.querySelector(
            '[data-spin-preview][data-theme="' + name + '"]',
          );
          return pane ? pane.getAttribute("data-mode") : null;
        };

        const pressCardMenu = async (name, label) => {
          const card = [...document.querySelectorAll('article[data-testid="theme-card"]')].find((c) =>
            [...c.querySelectorAll("button")].some((b) => (b.textContent ?? "").trim() === name)
          );
          const menu = card?.querySelector("studio-theme-menu");
          menu?.querySelector("button")?.click();
          await wait(300);
          const item = [...(menu?.querySelectorAll('[role="menuitem"]') ?? [])].find((b) => (b.textContent ?? "").trim() === label);
          item?.click();
          await wait(500);
        };
        const navTo = async (route) => {
          if (route === "/") {
            document.querySelector('[data-testid="studio-home"]')?.click();
            await wait(1200);
            return;
          }
          const trigger = document.querySelector('[data-testid="studio-nav"]');
          trigger?.click();
          await wait(250);
          const target = route.startsWith("/themes/") || route.startsWith("/tokens/") ? "/tokens" : route;
          document.querySelector('studio-nav [role="menuitem"][data-value="' + target + '"]')?.click();
          await wait(1200);
        };

        await pressCardMenu("neobrutalist", "Remove dark mode");
        await pressCardMenu("neumorphic", "Remove light mode");

        await seat("minimal");
        await pageCycleTo("dark");
        const dark = paneMode("minimal") === "dark";

        const seatedLightOnly = (await seat("neobrutalist")) === "seated";
        // Poll for settled state (hide flows via effect); name root part explicitly (trigger mirrors data-single-mode).
        const rootOf = () => document.querySelector('[data-testid="mode-button"]')?.closest('[data-part="root"]') ?? null;
        for (let i = 0; i < 150 && (rootOf() === null || !rootOf().hasAttribute("hidden")); i++) await wait(100);
        const clamped = paneMode("neobrutalist") === "light";
        const button = document.querySelector('[data-testid="mode-button"]');
        const disabled = button ? button.disabled === true : false;
        const hostHidden = rootOf()?.hasAttribute("hidden") ?? false;
        const before = paneMode("neobrutalist");
        if (button) { button.click(); await wait(400); }
        const held = paneMode("neobrutalist") === "light" && paneMode("neobrutalist") === before;
        const cycled = button ? button.getAttribute("data-choice") === "light" || button.disabled === true : false;

        await navTo("/themes/colors");
        const onAnotherRoute = paneMode("neobrutalist") === "light" && (document.getElementById("app")?.innerText ?? "").indexOf("does not build") === -1;

        await navTo("/brand");

        await seat("neumorphic");
        for (let i = 0; i < 150 && (rootOf() === null || !rootOf().hasAttribute("hidden")); i++) await wait(100);
        const darkOnlyClamped = paneMode("neumorphic") === "dark";
        const darkButton = document.querySelector('[data-testid="mode-button"]');
        const darkOnlyDisabled = darkButton ? darkButton.disabled === true : false;
        const darkOnlyHidden = rootOf()?.hasAttribute("hidden") ?? false;

        await pressCardMenu("neobrutalist", "Discard changes");
        await pressCardMenu("neumorphic", "Discard changes");

        await seat("minimal");
        await pageCycleTo("light");
        const restored = paneMode("minimal") === "light";
        async function pageCycleTo(want) {
          for (let press = 0; press < 3; press++) {
            const worn = document.querySelector("[data-spin-preview]")?.getAttribute("data-mode");
            if (worn === want) return;
            await cycle();
          }
        }

        return { dark, seatedLightOnly, clamped, held, disabled, hidden: hostHidden, cycled, onAnotherRoute, darkOnlyClamped, darkOnlyDisabled, darkOnlyHidden, restored };
      })()`,
    );

    assert(
      probe.dark && probe.seatedLightOnly && probe.clamped && probe.held &&
        probe.disabled && probe.hidden && probe.cycled && probe.onAnotherRoute &&
        probe.darkOnlyClamped && probe.darkOnlyDisabled && probe.darkOnlyHidden && probe.restored,
      `dark=${probe.dark} seated=${probe.seatedLightOnly} clamp=${probe.clamped} ` +
        `held=${probe.held} disabled=${probe.disabled} hidden=${probe.hidden} cycle=${probe.cycled} ` +
        `route=${probe.onAnotherRoute} dark-only=${probe.darkOnlyClamped} ` +
        `dark-off=${probe.darkOnlyDisabled} dark-hidden=${probe.darkOnlyHidden} restored=${probe.restored}`,
    );
  });
});

/** The computed facts a parity claim compares. */
interface Snap {
  readonly transform: string;
  readonly shadow: string;
  readonly background: string;
  readonly border: string;
}

/** Classless preview controls rest/hover as the theme's specimen does, on every route. */
test("a classless control behaves the theme's way on every route", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/`);
    await page.followRail("/brand");
    const before = await page.editingName();

    const seat = await page.chooseTheme("neobrutalist");
    assert(seat === "seated", `seating neobrutalist stopped at ${seat}`);

    const trigger =
      `[...document.querySelectorAll('[data-theme="neobrutalist"] button')].find((b) => b.textContent.trim() === "New palette")`;
    const read = (element: string) =>
      `(() => {
        const b = ${element};
        if (!b) return null;
        const s = getComputedStyle(b);
        return { transform: s.transform, shadow: s.boxShadow, background: s.backgroundColor, border: s.borderTopColor + " " + s.borderTopWidth };
      })()`;
    // The specimen mounts in an isolated shadow sheet; the locator reaches
    // across it where a document query cannot.
    const specimenSnap = async (): Promise<Snap | null> =>
      page.page.locator('button:text-is("Secondary")').first().evaluate((b) => {
        const s = getComputedStyle(b);
        return {
          transform: s.transform,
          shadow: s.boxShadow,
          background: s.backgroundColor,
          border: `${s.borderTopColor} ${s.borderTopWidth}`,
        };
      });

    const triggerRest = await page.eval<Snap | null>(read(trigger));
    const reachedTrigger = await page.hover('button:text-is("New palette")');
    assert(
      reachedTrigger === "hovered",
      `the pointer reached the trigger: ${reachedTrigger}`,
    );
    const triggerHover = await page.eval<Snap | null>(read(trigger));

    // Two hops: rail → `/components`, side list → component (one hop stays put, comparing trigger with itself).
    await page.followRail("/components");
    await page.followRail("/components/button");
    const heading = await page.eval<string | null>(
      `document.querySelector("#app h1")?.textContent ?? null`,
    );
    assert(
      heading === "button",
      `the button page opened a route apart: ${heading}`,
    );
    // Park: pointer may already hover the specimen this page renders first.
    await page.parkPointer();
    const specimenRest = await specimenSnap();
    const reachedSpecimen = await page.hover('button:text-is("Secondary")');
    assert(
      reachedSpecimen === "hovered",
      `the pointer reached the specimen: ${reachedSpecimen}`,
    );
    const specimenHover = await specimenSnap();

    if (
      triggerRest === null || triggerHover === null || specimenRest === null ||
      specimenHover === null
    ) {
      throw new Error("a button was not on its page");
    }
    deepStrictEqual(
      triggerRest,
      specimenRest,
      "the same control rests the same way, a route apart",
    );
    deepStrictEqual(
      triggerHover,
      specimenHover,
      "and moves the same way under the pointer",
    );
    assert(
      specimenHover.transform !== "none",
      `neobrutalist states a lift, so the specimen moves: ${specimenHover.transform}`,
    );

    await page.followRail("/");
    await page.chooseTheme(before);
  });
});


/** Contract dock is chrome: names classes, no buttons, caption below loudest weight. */
test("the component-token controls read as chrome, not as calls to action", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/`);
    const seat = await page.chooseTheme("neobrutalist");
    assert(seat === "seated", `seating neobrutalist stopped at ${seat}`);
    await page.goto(`${studioUrl()}/components/component-menu?scope=library`);
    await page.settle(1500);
    const snap = await page.eval<
      | { readonly rows: number; readonly buttons: number; readonly captionWeight: number }
      | string
    >(
      `(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        for (let i = 0; i < 50; i++) {
          const tab = [...document.querySelectorAll('button[role="tab"]')].find((b) =>
            (b.textContent ?? "").trim().startsWith("Contract")
          );
          if (tab instanceof HTMLButtonElement) tab.click();
          await wait(400);
          const dock = document.querySelector('aside[aria-label="Inspector"]');
          const table = dock?.querySelector('[aria-label="Classes and tags"]');
          if (table && tab instanceof HTMLButtonElement) {
            await wait(400);
            if (!document.contains(table) || !dock.contains(table)) continue;
            const caption = [...dock.querySelectorAll("span")].find((s) =>
              (s.textContent ?? "").trim() === "Classes & tags"
            );
            if (!(caption instanceof HTMLElement)) continue;
            const weight = Number.parseInt(getComputedStyle(caption).fontWeight, 10);
            if (!Number.isFinite(weight)) continue;
            return {
              rows: table.querySelectorAll("tbody tr").length,
              buttons: [...dock.querySelectorAll("button")].filter((b) =>
                b.getAttribute("role") !== "tab" &&
                b.getAttribute("aria-label") !== "Collapse contextual dock"
              ).length,
              captionWeight: weight,
            };
          }
          await wait(200);
        }
        return "absent";
      })()`,
    );
    if (typeof snap === "string") throw new Error("the machine contract never opened: " + snap);
    assert(snap.rows > 0, "the contract names no classes or tags");
    deepStrictEqual(
      snap.buttons,
      0,
      "the contract carries calls to action",
    );
    assert(
      snap.captionWeight < 700,
      "the contract caption wears the theme's loudest weight: " + snap.captionWeight,
    );
  });
});

/** Negative tracking rests where its row says; decrement stays live. */
test("a negative tracking rests where the row says it does", async () => {
  await withPage(async (page) => {
    await page.goto(`${studioUrl()}/`);
    const seatedTrack = await seatTheme(page, "minimal");
    assert(seatedTrack === "seated", `minimal never seated: ${seatedTrack}`);
    await page.goto(`${studioUrl()}/themes/type/ramps`);
    await page.settle(800);

    const track = await page.eval<
      { value: string; code: string; decDisabled: boolean | null } | null
    >(
      `(() => {
        const input = document.querySelector('[id="token-font.tracking.tight"]');
        if (!input) return null;
        const dec = document.querySelector('[id="token-font.tracking.tight-dec"]');
        const code = input.closest("li")?.querySelector("code[hidden]")?.textContent ?? "";
        return { value: input.value, code, decDisabled: dec ? dec.disabled : null };
      })()`,
    );
    assert(
      track !== null && Number.parseFloat(track.code) < 0 &&
        Number.parseFloat(track.value) === Number.parseFloat(track.code) &&
        track.decDisabled === false,
      `tracking: value=${track?.value} code=${track?.code} decDisabled=${track?.decDisabled}`,
    );
  });
});
