/**
 * Visual check harness: one browser session against one app, one report.
 * `CheckConfig` supplies what the harness cannot guess (routes, themes,
 * seeding, readiness, self-report); every page-side function appears in the
 * tab by source, so each must carry everything it reads. A run compares its
 * findings against the committed baseline; `--allow-baseline` makes the
 * delta the exit code.
 */

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { chromium, firefox, type Page } from "playwright-core";
import {
  AUDIT_GLOBAL,
  type AuditFinding,
  auditInstallScript,
  type AuditResult,
  type ContrastFinding,
} from "./audit.ts";

export { AUDIT_GLOBAL, auditInstallScript };
export type { AuditFinding, AuditResult, ContrastFinding };
import {
  animationsSettled,
  blankDocument,
  hoverCandidates,
  type HoverPoint,
  hoverPoint,
  domSettled,
} from "./page.ts";
import {
  allMarked,
  markedSelector,
  STATE_MARK,
  STATE_PSEUDO,
  type StateCandidate,
  stateCandidates,
  stateDetail,
  stateFocus,
  stateGuard,
  statesFor,
  stateSubject,
  type SubjectState,
} from "./state.ts";
import { STROBE_FLOOR_MS } from "@spinjs/theme";
/** Lowest ratio a text node may measure against its background. */
const MIN_CONTRAST = 4.5;
/** Theme contract floor: endless animations below it are strobes. */
const STROBE_MS = STROBE_FLOOR_MS;
const AUDIT_OPTIONS = { minContrast: MIN_CONTRAST, strobeMs: STROBE_MS };
const VIEWPORT = { width: 1280, height: 800 };

/** Parses the `--viewport` flag: `1440x900`, not `1440,900`. */
function parseViewport(value: string): { width: number; height: number } {
  const match = /^(\d+)x(\d+)$/.exec(value.trim());
  if (match === null) {
    throw new Error(`--viewport wants WxH, got "${value}"`);
  }
  return { width: Number(match[1]), height: Number(match[2]) };
}

const RENDER_TIMEOUT_MS = 20000;
const NAV_SETTLE_MS = 150;

function pageWentAway(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("Execution context was destroyed")
  );
}

class DocumentChanged extends Error {}

interface LoadedDocument {
  readonly ready: boolean;
  readonly documentVersion: number;
}

export type CheckName =
  | "contrast"
  | "state-contrast"
  | "zero-area-interactive"
  | "strobe-animation"
  | "geometry"
  | "aria"
  | "console-error"
  | "failed-request"
  | "render-defect";

const CHECKS: readonly CheckName[] = [
  "contrast",
  "state-contrast",
  "zero-area-interactive",
  "strobe-animation",
  "geometry",
  "aria",
  "console-error",
  "failed-request",
  "render-defect",
];

/** Checks reported but not deciding the run; empty means every check is fatal. */
const ADVISORY_CHECKS: readonly CheckName[] = [];

/** One thing the check found, complete enough to appear in a baseline. */
export interface Finding {
  readonly route: string;
  readonly theme: string;
  readonly mode: string;
  readonly check: CheckName;
  /** What the finding is about, so a later run can tell it from its neighbours. */
  readonly subject: string;
  /** What was measured, as one line. */
  readonly detail: string;
  /** The state the subject was measured in. */
  readonly state: SubjectState;
}

/** Baseline identity; the measured value is deliberately excluded. */
export function findingKey(finding: Finding): string {
  return [
    finding.route,
    finding.theme,
    finding.mode,
    finding.check,
    finding.state,
    finding.subject,
  ].join("|");
}

// ── the app the harness is pointed at ───────────────────────────────────────

export interface Route {
  /** The hash the app routes on, without the leading '#'. */
  readonly hash: string;
  /** Absolute path the app routes on, e.g. "/colors". When set, loads `${url}${path}${query ?? ""}` instead of `${url}#${hash}`. */
  readonly path?: string;
  /** Query string appended after path or hash, e.g. "?mode=drawer". */
  readonly query?: string;
  /** The heading the route has to render, when it has one to render. */
  readonly expectHeading: string | null;
}

function routeUrl(base: string, route: Route): string {
  const target = route.path ?? `#${route.hash}`;
  return `${base}${target}${route.query ?? ""}`;
}

export interface Matrix {
  readonly route: Route;
  readonly theme: string;
  readonly mode: string;
}

/** One geometry claim, and what the browser measured for it. */
export interface GeometryClaim {
  readonly id: string;
  readonly ok: boolean;
  /** What was measured, as one line. */
  readonly detail: string;
}

/** What the app reports about the page once it has painted. */
export interface FrameState {
  readonly heading: string | null;
  readonly text: string;
  /** What the app says the theme and mode are. */
  readonly theme: string | null;
  readonly mode: string | null;
}

/** The app-side probes, each serialised into the tab by its source. */
export interface PageAdapter {
  /** True once the app has booted on the route it was given. */
  readonly renderReady: () => boolean;
  /** What the rendered page looks like to someone reading it. */
  readonly pageState: () => FrameState;
  /** Seeds the theme and mode the way the app itself stores them. */
  readonly seedTheme: (seed: {
    readonly theme: string;
    readonly mode: string;
  }) => void | Promise<void>;
  /** The geometry claims a route is held to; routes with none carry none. */
  readonly geometryClaimsFor: (hash: string) => readonly string[];
  /** The claims, measured where they render. */
  readonly geometryAudit: (options: {
    readonly claims: readonly string[];
  }) => readonly GeometryClaim[];
}

/** What the harness cannot know: the app it is checking. */
export interface CheckConfig {
  /** Relative --out/--baseline values resolve against this directory. */
  readonly baseDir: string;
  /** The URL to check when --url is not given. */
  readonly defaultUrl: string;
  /** The route source, e.g. the app's own registry rather than a list beside it. */
  readonly routes: () => readonly Route[];
  /** The themes to render when --themes is not given. */
  readonly themes: readonly string[];
  /** The modes a theme is checked in, e.g. `base` plus its own `dark`. */
  readonly modesFor: (theme: string) => readonly string[];
  /** The chrome hover states are measured on, or null for the resting page. */
  readonly hoverSelector: string | null;
  /**
   * Where the state-contrast pass looks for controls to drive.
   *
   * The app knows which of its parts are chrome and which are the specimen:
   * the harness can drive a control but it cannot tell a nav row from a
   * button. Null for an app that has no controls to drive.
   */
  readonly stateScope: string | null;
  /** Where screenshots go. */
  readonly outDir: string;
  /** The baseline to compare against. */
  readonly baseline: string;
  /** Body text that means the route rendered an error instead of content. */
  readonly errorText: readonly string[];
  /** The page conventions the harness cannot guess. */
  readonly page: PageAdapter;
}

// ── the run ─────────────────────────────────────────────────────────────────

interface Options {
  readonly url: string;
  readonly routes: readonly Route[];
  readonly matrix: readonly { theme: string; mode: string }[];
  readonly hover: string | null;
  readonly outDir: string;
  readonly baseline: string | null;
  readonly writeBaseline: string | null;
  readonly allowBaseline: boolean;
  readonly chrome: string | undefined;
  readonly firefox: string | undefined;
  /** Measure the states the app's controls can be in. */
  readonly stateContrast: boolean;
  /** Let the state-contrast findings decide the run. */
  readonly stateStrict: boolean;
}

interface ComboResult {
  readonly matrix: Matrix;
  readonly measured: number;
  readonly unresolved: number;
  readonly hovered: number;
  /** The states the state-contrast pass drove. */
  readonly states: number;
  readonly screenshot: string | null;
  readonly findings: readonly Finding[];
}

/** What the console and the network said while one combo was on screen. */
class PageLog {
  #errors = new Set<string>();
  #failures = new Set<string>();

  install(page: Page): void {
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const line = message.text().slice(0, 300);
      // Refused resources are reported from the request below, with the reason.
      if (line === "" || line.startsWith("Failed to load resource")) return;
      this.#errors.add(line);
    });
    page.on("pageerror", (error) => {
      const line = error.message.slice(0, 300);
      if (line !== "") this.#errors.add(line);
    });
    page.on("requestfailed", (request) => {
      const reason = request.failure()?.errorText ?? "failed";
      // Navigation aborts in-flight requests; both browsers' names are ignored.
      if (reason === "net::ERR_ABORTED" || reason === "NS_BINDING_ABORTED") {
        return;
      }
      this.#failures.add(`${request.url()} — ${reason}`);
    });
  }

  reset(): void {
    this.#errors.clear();
    this.#failures.clear();
  }

  take(): { errors: readonly string[]; failures: readonly string[] } {
    return { errors: [...this.#errors], failures: [...this.#failures] };
  }
}

class Driver {
  readonly #page: Page;
  readonly #log: PageLog;
  readonly #options: Options;
  readonly #config: CheckConfig;
  /** True when the pointer is parked where the browser hit-tests nothing. */
  #pointerParked = true;
  #documentVersion = 0;

  constructor(page: Page, log: PageLog, options: Options, config: CheckConfig) {
    this.#page = page;
    this.#log = log;
    this.#options = options;
    this.#config = config;
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) this.#documentVersion++;
    });
  }

  async evalPage<T>(expression: string): Promise<T> {
    return (await this.#page.evaluate(expression)) as T;
  }

  /** A page-side function, called with a JSON argument. */
  async #call<T>(source: string, args?: unknown): Promise<T> {
    const expression =
      args === undefined
        ? `(${source})()`
        : `(async () => await (${source})(${JSON.stringify(args)}))()`;
    return await this.evalPage<T>(expression);
  }

  /** A pointer outside the viewport, where the browser hit-tests nothing. */
  async neutralPointer(): Promise<void> {
    await this.#page.mouse.move(-100, -100);
    this.#pointerParked = true;
  }

  /** Seeds theme/mode as the app stores them, so later reloads boot on them. */
  async seed(theme: string, mode: string): Promise<void> {
    this.#log.reset();
    await this.#load(`${this.#options.url}`);
    await this.#call(this.#config.page.seedTheme.toString(), { theme, mode });
  }

  /**
   * Loads a fresh document. The about:blank detour forces a real load: a
   * hash-only URL would keep the previous document, measured as this route.
   */
  async #load(url: string): Promise<LoadedDocument> {
    await this.#page
      .goto("about:blank", {
        waitUntil: "domcontentloaded",
        timeout: RENDER_TIMEOUT_MS,
      })
      .catch(() => {});
    await this.#waitFor(blankDocument.toString());
    await this.#page
      .goto(url, {
        waitUntil: "domcontentloaded",
        timeout: RENDER_TIMEOUT_MS,
      })
      .catch(() => {});
    const ready = await this.#waitFor(this.#config.page.renderReady.toString());
    await this.#waitFor(animationsSettled.toString());
    await this.#waitFor(domSettled.toString());
    return { ready, documentVersion: this.#documentVersion };
  }

  /** Loads a route, parks the pointer, and reads its frame state. */
  private async loadState(route: Route): Promise<{
    readonly ready: boolean;
    readonly documentVersion: number;
    readonly state: FrameState;
  }> {
    const loaded = await this.#load(routeUrl(this.#options.url, route));
    await this.neutralPointer();
    const state = await this.#call<FrameState>(
      this.#config.page.pageState.toString(),
    );
    if (loaded.documentVersion !== this.#documentVersion) {
      throw new DocumentChanged();
    }
    return {
      ready: loaded.ready,
      documentVersion: loaded.documentVersion,
      state,
    };
  }

  /** Polls a page-side predicate until it is true, or until the deadline. */
  async #waitFor(source: string): Promise<boolean> {
    const deadline = Date.now() + RENDER_TIMEOUT_MS;
    while (Date.now() < deadline) {
      try {
        if (await this.#call<boolean>(source)) return true;
      } catch (error) {
        if (!pageWentAway(error)) throw error;
      }
      await sleep(50);
    }
    return false;
  }

  /** The geometry claims this route is held to, measured where it renders. */
  private async geometry(route: Route): Promise<readonly GeometryClaim[]> {
    const { geometryAudit, geometryClaimsFor } = this.#config.page;
    const claims = geometryClaimsFor(route.hash);
    if (claims.length === 0) return [];
    return await this.#call<readonly GeometryClaim[]>(
      geometryAudit.toString(),
      { claims },
    );
  }

  /** ARIA integrity of rendered machine parts; `[data-scope]` is the contract. */
  private async aria(): Promise<
    readonly { id: string; ok: boolean; detail: string }[]
  > {
    const audit = () => {
      const isPainted = (el: Element): boolean => {
        const box = el as HTMLElement;
        return (
          box.offsetWidth > 0 ||
          box.offsetHeight > 0 ||
          el.getClientRects().length > 0
        );
      };
      const label = (el: Element): string => {
        const tag = el.tagName.toLowerCase();
        const part = el.getAttribute("data-part");
        return part === null ? tag : `${tag}[data-part=${part}]`;
      };
      const parts = [
        ...document.querySelectorAll<HTMLElement>("[data-scope]"),
      ].filter(isPainted);
      const bad: string[] = [];
      const referenceAttributes = [
        "aria-labelledby",
        "aria-describedby",
        "aria-controls",
        "aria-owns",
      ] as const;
      const ids = new Map<string, number>();
      for (const el of parts) {
        const id = el.getAttribute("id");
        if (id !== null && id !== "") ids.set(id, (ids.get(id) ?? 0) + 1);
        for (const attribute of referenceAttributes) {
          const value = el.getAttribute(attribute);
          if (value === null) continue;
          for (const target of value.split(/\s+/)) {
            if (target === "") continue;
            if (document.getElementById(target) === null) {
              bad.push(`${label(el)}: ${attribute} -> #${target} missing`);
            }
          }
        }
        const expanded = el.getAttribute("aria-expanded");
        if (expanded !== null && expanded !== "true" && expanded !== "false") {
          bad.push(`${label(el)}: aria-expanded=${expanded} invalid`);
        }
        const role = el.getAttribute("role");
        if (role === "button" || role === "combobox") {
          const tabindex = el.getAttribute("tabindex");
          const explicit = tabindex !== null && /^\d+$/.test(tabindex);
          const tag = el.tagName.toLowerCase();
          const native =
            tag === "button" ||
            tag === "input" ||
            (tag === "a" && el.hasAttribute("href"));
          if (!explicit && !native) {
            bad.push(`${label(el)}: role=${role} not focusable`);
          }
        }
      }
      for (const [id, count] of ids) {
        if (count > 1) bad.push(`duplicate id ${id} on ${count} parts`);
      }
      return [
        {
          id: "aria-integrity",
          ok: bad.length === 0,
          detail:
            bad.length === 0
              ? `${parts.length} machine parts: ARIA references resolve, ids unique`
              : bad.join(", "),
        },
      ];
    };
    type Claim = { id: string; ok: boolean; detail: string };
    return await this.#call<readonly Claim[]>(audit.toString());
  }

  async check(matrix: Matrix): Promise<ComboResult> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.#checkOnce(matrix);
      } catch (error) {
        // A dev-server reload invalidates measurements from the departing document.
        if (
          attempt >= 2 ||
          (!(error instanceof DocumentChanged) && !pageWentAway(error))
        ) {
          throw error;
        }
      }
    }
  }

  async #checkOnce(matrix: Matrix): Promise<ComboResult> {
    const { route, theme, mode } = matrix;
    const findings: Finding[] = [];
    this.#log.reset();
    const rest = (
      check: CheckName,
      subject: string,
      detail: string,
    ): Finding => ({
      route: route.hash,
      theme,
      mode,
      check,
      subject,
      detail,
      state: "rest",
    });
    let { ready, documentVersion, state } = await this.loadState(route);

    // A boot that beat the theme write reads null; one reload catches that race.
    if (ready && (state.theme !== theme || state.mode !== mode)) {
      ({ ready, documentVersion, state } = await this.loadState(route));
    }
    // Still mismatched: everything below would measure another rendering.
    if (ready && (state.theme !== theme || state.mode !== mode)) {
      throw new Error(
        `${route.hash} · ${theme}/${mode}: rendered as ${state.theme}/${state.mode}`,
      );
    }
    if (!ready) {
      findings.push(
        rest(
          "render-defect",
          "render readiness",
          `page did not become ready within ${RENDER_TIMEOUT_MS}ms`,
        ),
      );
    }
    findings.push(
      ...renderDefects(route, state, theme, mode, this.#config.errorText),
    );

    for (const claim of await this.geometry(route)) {
      if (!claim.ok) findings.push(rest("geometry", claim.id, claim.detail));
    }

    for (const claim of await this.aria()) {
      if (!claim.ok) findings.push(rest("aria", claim.id, claim.detail));
    }

    const rested = await this.audit(null);
    for (const finding of rested.findings) {
      findings.push(toFinding(finding, matrix, "rest"));
    }

    let hovered = 0;
    if (this.#options.hover !== null) {
      const candidates = await this.#call<readonly { index: number }[]>(
        hoverCandidates.toString(),
        this.#options.hover,
      );
      for (const candidate of candidates) {
        const result = await this.hover(candidate.index);
        hovered++;
        for (const finding of result.findings) {
          findings.push(toFinding(finding, matrix, "hover"));
        }
      }
      await this.neutralPointer();
    }

    let states = 0;
    if (this.#options.stateContrast) {
      const driven = await this.stateContrast(matrix);
      states = driven.states;
      findings.push(...driven.findings);
    }
    await sleep(NAV_SETTLE_MS);

    const log = this.#log.take();
    for (const error of log.errors) {
      findings.push(rest("console-error", error, "reached the console"));
    }
    for (const failure of log.failures) {
      findings.push(
        rest("failed-request", failure, "the request did not complete"),
      );
    }

    // Screenshots exist to show a human a finding; clean combos keep none.
    const screenshot =
      findings.length === 0
        ? null
        : await this.screenshot(screenshotName(matrix));

    if (documentVersion !== this.#documentVersion) throw new DocumentChanged();
    return {
      matrix,
      measured: rested.measured,
      unresolved: rested.unresolved,
      hovered,
      states,
      screenshot,
      findings,
    };
  }

  /** Whole-page audit, or one element's (with its hover check in the same trip). */
  private async audit(
    root: { selector: string; index: number } | null,
  ): Promise<AuditResult & { hovered: boolean }> {
    const options = AUDIT_OPTIONS;
    if (root === null) {
      const result = await this.evalPage<AuditResult>(
        `globalThis.${AUDIT_GLOBAL}(${JSON.stringify(options)})`,
      );
      return { ...result, hovered: false };
    }
    const expression = [
      "(() => {",
      `const el = document.querySelectorAll(${JSON.stringify(
        root.selector,
      )})[${root.index}] ?? null;`,
      `const result = globalThis.${AUDIT_GLOBAL}({ ...${JSON.stringify(
        options,
      )}, root: el });`,
      "return { findings: result.findings, measured: result.measured,",
      '         unresolved: result.unresolved, hovered: el !== null && el.matches(":hover") };',
      "})()",
    ].join("\n");
    return this.evalPage<AuditResult & { hovered: boolean }>(expression);
  }

  private async hover(
    index: number,
  ): Promise<AuditResult & { hovered: boolean }> {
    const selector = this.#options.hover ?? "";
    const point = await this.#call<HoverPoint | null>(hoverPoint.toString(), {
      selector,
      index,
    });
    if (point === null) {
      return { findings: [], measured: 0, unresolved: 0, hovered: false };
    }
    await this.#page.mouse.move(point.x, point.y);
    // Wait out the page's own hover transition, if it has one, so the state
    // measured is the state it settles in.
    if (point.settleMs > 0) await sleep(point.settleMs);
    const result = await this.audit({ selector, index });
    if (!result.hovered) {
      // Occluded, or `pointer-events: none`: no hover state exists to measure.
      return { findings: [], measured: 0, unresolved: 0, hovered: false };
    }
    return result;
  }

  /** Drives every offered control through its states, measuring each. */
  private async stateContrast(matrix: Matrix): Promise<{
    readonly states: number;
    readonly findings: readonly Finding[];
  }> {
    const scope = this.#config.stateScope;
    if (scope === null) return { states: 0, findings: [] };
    // The page is measured, not operated: a press that lands on a link would
    // navigate, and the document the measurement was taken in would be gone.
    await this.#call(stateGuard.toString());
    const candidates = await this.#call<readonly StateCandidate[]>(
      stateCandidates.toString(),
      { scope, mark: STATE_MARK },
    );
    const findings: Finding[] = [];
    let states = 0;
    for (let index = 0; index < candidates.length; index++) {
      const candidate = candidates[index];
      if (candidate === undefined) continue;
      // Where the pointer reaches the control, found once: the point is the
      // same for every state, and finding it scrolls the page.
      const point = await this.#point(index);
      const driven = await this.#drive(candidate, index, point);
      states += driven.states;
      for (const finding of driven.findings) {
        findings.push({
          route: matrix.route.hash,
          theme: matrix.theme,
          mode: matrix.mode,
          check: "state-contrast",
          ...finding,
        });
      }
    }
    await this.neutralPointer();
    return { states, findings };
  }

  /**
   * Drives one candidate through its states in reader order (pointer, press,
   * keyboard), each measured with earlier states in place. A measurement
   * whose claimed state was not reached is discarded by `#measure`.
   */
  async #drive(
    candidate: StateCandidate,
    index: number,
    point: HoverPoint | null,
  ): Promise<{
    readonly states: number;
    readonly findings: readonly Omit<
      Finding,
      "route" | "theme" | "mode" | "check"
    >[];
  }> {
    const findings: Omit<Finding, "route" | "theme" | "mode" | "check">[] = [];
    let states = 0;
    // The pointer is over the control.
    let onControl = false;
    // The pointer is down on the control.
    let held = false;
    // The control holds the focus, because it was pressed.
    let focused = false;
    // Release away from the control: up on top of it is a click, and a click
    // on a link is a route change.
    const releaseOffControl = async (): Promise<void> => {
      await this.#page.mouse.move(-100, -100);
      await this.#page.mouse.up();
      held = false;
      onControl = false;
      this.#pointerParked = true;
    };
    const moveOntoControl = async (point: HoverPoint): Promise<void> => {
      await this.#page.mouse.move(point.x, point.y);
      onControl = true;
      this.#pointerParked = false;
    };
    const pressOnControl = async (point: HoverPoint): Promise<void> => {
      if (!onControl) await moveOntoControl(point);
      await this.#page.mouse.down();
      held = true;
    };
    for (const state of statesFor(candidate)) {
      switch (state) {
        case "rest":
        case "disabled": {
          // Nothing hovered, nothing focused: the control as it is found.
          if (!this.#pointerParked) await this.neutralPointer();
          // The control may still be fading from an earlier hover: measure
          // the settled state, not the way there.
          if (point !== null) await this.#settle(point);
          onControl = false;
          focused = false;
          break;
        }
        case "hover": {
          if (point === null) continue;
          await moveOntoControl(point);
          await this.#settle(point);
          break;
        }
        case "active": {
          if (point === null) continue;
          await pressOnControl(point);
          await this.#settle(point);
          break;
        }
        case "focus": {
          // The focus a pointer press leaves behind: the control is focused,
          // and the ring is not drawn, because the reader did not ask for it.
          if (!candidate.focusable) continue;
          if (!focused) {
            if (point === null) continue;
            await pressOnControl(point);
            await releaseOffControl();
            focused = true;
          }
          if (point !== null) await this.#settle(point);
          break;
        }
        case "focus-visible": {
          if (!candidate.focusable) continue;
          // A key press is what makes the focus visible: the keyboard
          // arrived, and the browser draws the ring for it.
          await this.#page.keyboard.press("Shift");
          await this.#call(stateFocus.toString(), {
            index,
            mark: STATE_MARK,
          });
          // The focus may repaint the control, and a control that fades its
          // ink is still fading when the measurement is taken.
          if (point !== null) await this.#settle(point);
          focused = true;
          break;
        }
      }
      const measured = await this.#measure(index, state);
      if (measured.reached) states++;
      for (const audit of measured.findings) {
        findings.push({
          subject: stateSubject(candidate.path, audit.sample),
          detail: stateDetail(audit.ratio, audit.color, audit.background),
          state,
        });
      }
      if (state === "active" && held) {
        await releaseOffControl();
        focused = candidate.focusable;
      }
    }
    if (held) await this.#page.mouse.up();
    return { states, findings };
  }

  /** Contrasts one candidate, only if its claimed pseudo-class matches. */
  async #measure(
    index: number,
    state: SubjectState,
  ): Promise<{
    readonly reached: boolean;
    readonly findings: readonly ContrastFinding[];
  }> {
    const options = AUDIT_OPTIONS;
    const resting = state === "rest" || state === "disabled";
    const expression = [
      "(() => {",
      `const all = [...document.querySelectorAll(${JSON.stringify(
        allMarked(),
      )})];`,
      `const el = all[${index}] ?? null;`,
      "const exclude = el === null ? []",
      "  : all.filter((other) => other !== el && el.contains(other));",
      // The resting measurement is taken of a page at rest: whatever the
      // last control left focused is let go of first.
      ...(resting
        ? [
            "const active = document.activeElement;",
            "if (active instanceof HTMLElement) active.blur();",
          ]
        : []),
      `const result = globalThis.${AUDIT_GLOBAL}({ ...${JSON.stringify(
        options,
      )}, root: el, includeInactive: true, exclude });`,
      "return { findings: result.findings,",
      `         reached: el !== null && el.matches(${JSON.stringify(
        STATE_PSEUDO[state],
      )}) };`,
      "})()",
    ].join("\n");
    const result = await this.evalPage<{
      findings: readonly AuditFinding[];
      reached: boolean;
    }>(expression);
    return {
      reached: result.reached,
      findings: result.reached
        ? result.findings.filter((finding) => finding.check === "contrast")
        : [],
    };
  }

  /** Where the pointer must reach to hover a candidate. */
  async #point(index: number): Promise<HoverPoint | null> {
    return await this.#call<HoverPoint | null>(hoverPoint.toString(), {
      selector: markedSelector(index),
      index: 0,
    });
  }

  /** Waits out a transition, if the control has one. */
  async #settle(point: HoverPoint): Promise<void> {
    if (point.settleMs > 0) await sleep(point.settleMs);
  }

  async screenshot(name: string): Promise<string> {
    await mkdir(this.#options.outDir, { recursive: true });
    const path = `${this.#options.outDir}/${name}.png`;
    // Frozen frame: a mid-sweep capture cannot be compared across runs.
    await this.#page.screenshot({ path, animations: "disabled" });
    return path;
  }
}

function renderDefects(
  route: Route,
  state: FrameState,
  theme: string,
  mode: string,
  errorText: readonly string[],
): readonly Finding[] {
  const defects: Finding[] = [];
  const finding = (subject: string, detail: string): Finding => ({
    route: route.hash,
    theme,
    mode,
    check: "render-defect",
    subject,
    detail,
    state: "rest",
  });
  if (route.expectHeading !== null && state.heading !== route.expectHeading) {
    defects.push(
      finding(
        "route heading",
        `expected "${route.expectHeading}", rendered "${
          state.heading ?? "nothing"
        }"`,
      ),
    );
  }
  if (errorText.some((text) => state.text.includes(text))) {
    defects.push(finding("route body", "rendered an error instead of content"));
  }
  if (state.text.length < 40) {
    defects.push(
      finding("route body", `rendered ${state.text.length} characters`),
    );
  }
  return defects;
}

function toFinding(
  audit: AuditFinding,
  matrix: Matrix,
  state: SubjectState,
): Finding {
  const { route, theme, mode } = matrix;
  const base = { route: route.hash, theme, mode, state };
  switch (audit.check) {
    case "contrast":
      return {
        ...base,
        check: "contrast",
        subject: `${audit.selector} "${audit.sample}"`,
        detail: `${audit.ratio.toFixed(
          2,
        )}:1 — ${audit.color} on ${audit.background}`,
      };
    case "zero-area-interactive":
      return {
        ...base,
        check: "zero-area-interactive",
        subject: `${audit.selector} "${audit.sample}"`,
        detail: "occupies no area, so no pointer reaches it",
      };
    case "strobe-animation":
      return {
        ...base,
        check: "strobe-animation",
        subject: `${audit.selector} ${audit.animation}`,
        detail: `endless loop at ${audit.durationMs}ms`,
      };
  }
}

function screenshotName(matrix: Matrix): string {
  const route = matrix.route.hash.replace(/^\/+/, "").replace(/\//g, "-");
  return `${route === "" ? "landing" : route}-${matrix.theme}-${matrix.mode}`;
}

function sleep(ms: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
}

// ── the report ──────────────────────────────────────────────────────────────

interface Baseline {
  readonly findings: readonly Finding[];
}

async function readBaseline(path: string): Promise<Baseline | null> {
  try {
    const parsed = JSON.parse(await readFile(path, "utf8")) as {
      findings?: unknown;
    };
    return {
      findings: Array.isArray(parsed.findings)
        ? (parsed.findings as Finding[])
        : [],
    };
  } catch {
    return null;
  }
}

interface Diff {
  readonly added: number;
  readonly removed: number;
  readonly addedFindings: readonly Finding[];
}

function diffAgainst(baseline: Baseline, findings: readonly Finding[]): Diff {
  const known = new Set(baseline.findings.map(findingKey));
  const current = new Map(
    findings.map((finding) => [findingKey(finding), finding]),
  );
  const added = [...current.keys()].filter((key) => !known.has(key));
  const removed = [...known].filter((key) => !current.has(key));
  const addedFindings: Finding[] = [];
  for (const key of added) {
    const finding = current.get(key);
    if (finding !== undefined) addedFindings.push(finding);
  }
  return {
    added: addedFindings.length,
    removed: removed.length,
    addedFindings,
  };
}

async function writeBaseline(
  path: string,
  results: readonly ComboResult[],
  options: Options,
): Promise<void> {
  const findings = results.flatMap((result) => result.findings);
  const counts: Record<string, number> = {};
  for (const finding of findings) {
    counts[finding.check] = (counts[finding.check] ?? 0) + 1;
  }
  const baseline = {
    url: options.url,
    themes: [...new Set(results.map((result) => result.matrix.theme))],
    modes: [...new Set(results.map((result) => result.matrix.mode))],
    routes: results.length,
    findings,
    counts,
  };
  // Atomic write: a half-written baseline would read as "no defects".
  const payload = `${JSON.stringify(baseline, null, 1)}\n`;
  const temporary = `${path}.partial`;
  await writeFile(temporary, payload, "utf8");
  await rename(temporary, path);
  console.log(`baseline written to ${path}: ${findings.length} findings`);
}

/** Findings for one place in one state, across all theme/mode pairs. */
function groupBy(findings: readonly Finding[]): readonly Group[] {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const key = [finding.route, finding.subject, finding.state].join("|");
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [finding]);
    else group.push(finding);
  }
  const ordered: Group[] = [];
  for (const group of groups.values()) {
    ordered.push({ findings: group });
  }
  return ordered;
}

interface Group {
  readonly findings: readonly Finding[];
}

/** Whether a check's findings decide the run (advisory checks report only). */
function isFatal(check: CheckName, options: Options): boolean {
  if (!ADVISORY_CHECKS.includes(check)) return true;
  return options.stateStrict;
}

async function report(
  results: readonly ComboResult[],
  options: Options,
  elapsedMs: number,
  viewport: { readonly width: number; readonly height: number },
): Promise<Diff> {
  const findings = results.flatMap((result) => result.findings);
  const combos = new Map<CheckName, { count: number; combos: Set<string> }>();
  for (const check of CHECKS) {
    combos.set(check, { count: 0, combos: new Set() });
  }
  for (const finding of findings) {
    const entry = combos.get(finding.check);
    if (entry === undefined) continue;
    entry.count++;
    entry.combos.add(`${finding.route}|${finding.theme}|${finding.mode}`);
  }

  const measured = results.reduce((sum, result) => sum + result.measured, 0);
  const unresolved = results.reduce(
    (sum, result) => sum + result.unresolved,
    0,
  );
  const probes = results.reduce((sum, result) => sum + result.hovered, 0);
  const states = results.reduce((sum, result) => sum + result.states, 0);
  const captured = results.filter(
    (result) => result.screenshot !== null,
  ).length;

  console.log(
    `\nspin visual check — ${results.length} combos over ` +
      `${options.routes.length} routes × ${options.matrix.length} theme/mode pairs`,
  );
  console.log(
    `url ${options.url} · viewport ${viewport.width}×${viewport.height} · ` +
      `${(elapsedMs / 1000).toFixed(1)}s`,
  );
  console.log(
    `${measured} text nodes measured · ${unresolved} skipped over a gradient · ` +
      `${probes} hover probes · ${states} state probes · ${captured} captures in ${options.outDir}`,
  );
  console.log("");
  console.log("CHECK                   FINDINGS  COMBOS  RESULT");
  for (const check of CHECKS) {
    const entry = combos.get(check) ?? { count: 0, combos: new Set<string>() };
    const ran = check !== "state-contrast" || options.stateContrast;
    const result = !ran
      ? "skipped"
      : entry.count === 0
        ? "ok"
        : isFatal(check, options)
          ? "FAIL"
          : "REPORT";
    console.log(
      `${check.padEnd(22)}  ${String(entry.count).padStart(8)}  ` +
        `${String(entry.combos.size).padStart(6)}  ${result}`,
    );
  }

  // Matrix repeats are reported once per place, with every measured value.
  for (const check of CHECKS) {
    const groups = groupBy(
      findings.filter((finding) => finding.check === check),
    );
    if (groups.length === 0) continue;
    console.log(
      `\n${isFatal(check, options) ? "FAIL" : "REPORT"} ${check} — ${groups.reduce(
        (sum, g) => sum + g.findings.length,
        0,
      )} findings in ${groups.length} places`,
    );
    for (const group of groups) {
      const first = group.findings[0];
      if (first === undefined) continue;
      console.log(
        `  ${first.route}${
          first.state === "rest" ? "" : ` (${first.state})`
        } · ${group.findings.length} pair${
          group.findings.length === 1 ? "" : "s"
        }`,
      );
      console.log(`      ${first.subject}`);
      const measured = new Map<string, number>();
      for (const finding of group.findings) {
        measured.set(finding.detail, (measured.get(finding.detail) ?? 0) + 1);
      }
      for (const [detail, count] of measured) {
        console.log(`      ${detail}${count > 1 ? ` (${count}×)` : ""}`);
      }
    }
  }

  if (options.baseline === null) {
    console.log("\nno baseline comparison");
    return { added: findings.length, removed: 0, addedFindings: findings };
  }
  const baseline = await readBaseline(options.baseline);
  if (baseline === null) {
    console.log(`\nno baseline at ${options.baseline}`);
    return { added: findings.length, removed: 0, addedFindings: findings };
  }
  const diff = diffAgainst(baseline, findings);
  const advisory = diff.addedFindings.filter(
    (finding) => !isFatal(finding.check, options),
  ).length;
  console.log(
    `\nbaseline ${options.baseline}: ${baseline.findings.length} findings known`,
  );
  console.log(
    `  +${diff.added} new since the baseline  -${diff.removed} no longer found`,
  );
  if (advisory > 0) {
    console.log(
      `  ${advisory} of the new findings are advisory: they are reported, ` +
        "not counted against the run",
    );
  }
  for (const finding of diff.addedFindings) {
    console.log(
      `  + ${finding.route} · ${finding.theme}/${finding.mode} — ${finding.subject}${
        finding.state === "rest" ? "" : ` (${finding.state})`
      }`,
    );
  }
  return diff;
}

// ── the entry point ─────────────────────────────────────────────────────────

function usage(config: CheckConfig): string {
  return `usage: check.ts [options]

  --url URL              app under test (default ${config.defaultUrl})
  --route SUBSTRING      only routes whose hash contains this (repeatable)
  --themes a,b,c         themes to render (default ${config.themes.join(", ")})
  --modes a,b,c          modes to render (default: each theme's own modes)
  --hover SELECTOR       elements to hover while measuring (default ${
    config.hoverSelector ?? "none"
  })
  --no-hover             measure the resting page only
  --no-state-contrast    skip driving every control through its states
  --state-contrast       accepted for compatibility; the pass is on by default
  --state-contrast-strict  accepted for compatibility; the pass is strict
  --out DIR              where screenshots go (default ${config.outDir})
  --baseline PATH        compare against this baseline (default ${config.baseline})
  --no-baseline          run without a baseline comparison
  --write-baseline PATH  write a baseline report to this path
  --allow-baseline       exit 0 when nothing new appears beyond the baseline
  --chrome PATH          Chromium executable to drive (default: playwright's own)
  --firefox PATH         Firefox executable to drive instead of Chromium
  --viewport WxH         viewport for every capture (default 1280x800)
  --help                 this message

checks: ${CHECKS.join(", ")}
`;
}

interface ParsedArgs {
  readonly values: Map<string, string[]>;
  readonly present: Set<string>;
}

function parseArgs(argv: readonly string[]): ParsedArgs {
  const values = new Map<string, string[]>();
  const present = new Set<string>();
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === undefined || !argument.startsWith("--")) continue;
    const equals = argument.indexOf("=");
    if (equals >= 0) {
      const key = argument.slice(2, equals);
      const value = argument.slice(equals + 1);
      values.set(key, [...(values.get(key) ?? []), value]);
      present.add(key);
      continue;
    }
    const key = argument.slice(2);
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith("--")) {
      values.set(key, [...(values.get(key) ?? []), next]);
      index++;
    }
    present.add(key);
  }
  return { values, present };
}

function selectRoutes(
  config: CheckConfig,
  filters: readonly string[],
): readonly Route[] {
  const routes = config.routes();
  if (filters.length === 0) return routes;
  return routes.filter((route) =>
    filters.some((filter) => route.hash.includes(filter)),
  );
}

function resolveMatrix(
  config: CheckConfig,
  themes: readonly string[],
  modes: readonly string[],
): readonly { theme: string; mode: string }[] {
  const chosen = themes.length === 0 ? config.themes : themes;
  const matrix: { theme: string; mode: string }[] = [];
  for (const theme of chosen) {
    if (!config.themes.includes(theme)) {
      throw new Error(
        `no theme named "${theme}". Known themes: ${config.themes.join(", ")}.`,
      );
    }
    // A theme's own modes: checking one rendering twice measures it twice.
    const declared = modes.length === 0 ? config.modesFor(theme) : modes;
    for (const mode of declared) matrix.push({ theme, mode });
  }
  return matrix;
}

/** A relative path in an argument, resolved against the app's own directory. */
function resolvePath(baseDir: string, value: string): string {
  return value.startsWith("/") ? value : `${baseDir}${value}`;
}

export async function runCheck(
  config: CheckConfig,
  argv: readonly string[],
): Promise<number> {
  const args = parseArgs(argv);
  if (args.present.has("help")) {
    console.log(usage(config).trimEnd());
    return 0;
  }
  const viewport =
    last(args.values.get("viewport")) === undefined
      ? VIEWPORT
      : parseViewport(last(args.values.get("viewport")) ?? "");
  const options: Options = {
    url: last(args.values.get("url")) ?? config.defaultUrl,
    routes: selectRoutes(config, args.values.get("route") ?? []),
    matrix: resolveMatrix(
      config,
      args.values.get("themes") ?? [],
      args.values.get("modes") ?? [],
    ),
    hover: args.present.has("no-hover")
      ? null
      : (last(args.values.get("hover")) ?? config.hoverSelector),
    outDir: resolvePath(
      config.baseDir,
      last(args.values.get("out")) ?? config.outDir,
    ),
    baseline: args.present.has("no-baseline")
      ? null
      : resolvePath(
          config.baseDir,
          last(args.values.get("baseline")) ?? config.baseline,
        ),
    writeBaseline: args.present.has("write-baseline")
      ? resolvePath(
          config.baseDir,
          last(args.values.get("write-baseline")) ?? config.baseline,
        )
      : null,
    allowBaseline: args.present.has("allow-baseline"),
    chrome: last(args.values.get("chrome")),
    firefox: last(args.values.get("firefox")),
    // On by default; `--no-state-contrast` is the quick-measurement hatch.
    stateContrast: !args.present.has("no-state-contrast"),
    stateStrict: !args.present.has("no-state-contrast"),
  };
  if (options.routes.length === 0) {
    console.error("no routes match the filters given");
    return 2;
  }

  const reachable = await checkReachable(options.url);
  if (reachable !== null) {
    console.error(reachable);
    return 2;
  }

  const browser =
    options.firefox !== undefined
      ? await firefox.launch({ executablePath: options.firefox })
      : await chromium.launch({
          executablePath: options.chrome,
          args: ["--no-sandbox", "--disable-dev-shm-usage"],
        });
  try {
    const page = await browser.newPage({ viewport });
    // The audit lives in the document; later evaluations are symbol lookups.
    await page.addInitScript({ content: auditInstallScript() });
    const log = new PageLog();
    log.install(page);
    const driver = new Driver(page, log, options, config);

    const startedAt = Date.now();
    const results: ComboResult[] = [];
    let seeded: { theme: string; mode: string } | null = null;
    const total = options.matrix.length * options.routes.length;
    let done = 0;
    for (const pair of options.matrix) {
      if (seeded?.theme !== pair.theme || seeded?.mode !== pair.mode) {
        await driver.seed(pair.theme, pair.mode);
        seeded = pair;
      }
      for (const route of options.routes) {
        const matrix: Matrix = { route, theme: pair.theme, mode: pair.mode };
        const result = await driver.check(matrix);
        results.push(result);
        done++;
        console.log(
          `[${done}/${total}] ${route.hash} · ${pair.theme}/${pair.mode} — ` +
            `${result.findings.length} findings`,
        );
      }
    }

    const diff = await report(
      results,
      options,
      Date.now() - startedAt,
      viewport,
    );
    if (options.writeBaseline !== null) {
      await writeBaseline(options.writeBaseline, results, options);
      // The refresh is the job; the exit code ignores the replaced baseline.
      return 0;
    }
    // Advisory findings do not decide the exit code.
    const fatal = results
      .flatMap((result) => result.findings)
      .filter((finding) => isFatal(finding.check, options));
    if (fatal.length === 0) return 0;
    const fatalAdded = diff.addedFindings.filter((finding) =>
      isFatal(finding.check, options),
    ).length;
    return options.allowBaseline && fatalAdded === 0 ? 0 : 1;
  } finally {
    await browser.close();
  }
}

function last(values: readonly string[] | undefined): string | undefined {
  return values === undefined || values.length === 0
    ? undefined
    : values[values.length - 1];
}

/** The reason the app is unreachable, or null when it answered. */
async function checkReachable(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    await fetch(url, { signal: controller.signal });
    return null;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return (
      `the app under test is not reachable at ${url} (${reason}). ` +
      `Start it first: bun run serve`
    );
  } finally {
    clearTimeout(timer);
  }
}
