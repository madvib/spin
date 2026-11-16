import { test } from "bun:test";
import assert, { deepStrictEqual } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseHTML } from "@spinjs/components/testing";
import { transformMarkup } from "../compiler/transform.ts";
import {
  bindActionProps,
  bindAttr,
  bindFor,
  bindSpread,
  bindText,
  controllerView,
  define,
  effect,
  on,
  own,
  placeSlot,
  projectSlots,
  provideController,
  runAction,
  signal,
  text,
  uniqueId,
} from "@spinjs/components/runtime";

const { window } = parseHTML("<!doctype html><html><body></body></html>");
const { document, customElements, HTMLElement, Element, Node } = window;
Object.assign(globalThis, { document, customElements, HTMLElement, Element, Node });

const RUNTIME = {
  define,
  own,
  runAction,
  on,
  bindAttr,
  bindText,
  bindFor,
  text,
  bindActionProps,
  bindSpread,
  placeSlot,
  projectSlots,
  signal,
  effect,
  controllerView,
  provideController,
  uniqueId,
};

const CARD_SOURCE = readFileSync(new URL("./card.spin", import.meta.url), "utf8");

let tagSeq = 0;
function mountCompiledCard(innerHtml: string): HTMLElement {
  const tag = `test-card-${++tagSeq}`;
  const js = transformMarkup(CARD_SOURCE, {
    id: `card-${tagSeq}.spin`,
    tag,
    actions: { imports: "", entries: [] },
  });
  const body = js
    .replace(/^import[^\n]*;\n/gm, "")
    .replace(/^export function /gm, "function ")
    .replace(/\bexport default [\s\S]*$/, "");
  new Function(...Object.keys(RUNTIME), body)(...Object.values(RUNTIME));
  const host = document.createElement(tag);
  host.innerHTML = innerHtml;
  document.body.appendChild(host);
  return host;
}

test("compiled card projects plain text into [data-part=card-content] while keeping unused slots empty", () => {
  const host = mountCompiledCard("Plain text body");
  try {
    const content = host.querySelector('[data-part="card-content"]');
    const header = host.querySelector('[data-part="card-header"]');
    const footer = host.querySelector('[data-part="card-footer"]');
    assert(content !== null, "card-content wrapper rendered");
    deepStrictEqual(content.textContent, "Plain text body");
    deepStrictEqual(header?.textContent ?? "", "");
    deepStrictEqual(footer?.textContent ?? "", "");
  } finally {
    host.remove();
  }
});

test("compiled card drops inter-slot whitespace so named-slot-only cards leave [data-part=card-content] empty", () => {
  const host = mountCompiledCard(
    '\n  <span slot="title">API</span>\n  <span slot="action"><button>Go</button></span>\n',
  );
  try {
    const title = host.querySelector('[data-part="card-title"]');
    const action = host.querySelector('[data-part="card-action"]');
    const content = host.querySelector('[data-part="card-content"]');
    deepStrictEqual(title?.textContent, "API");
    deepStrictEqual(action?.textContent, "Go");
    deepStrictEqual(content?.childNodes.length, 1);
    deepStrictEqual(content?.childNodes[0]?.nodeType, 8);
  } finally {
    host.remove();
  }
});

test("compiled card projects header, title, description, action, default body, and footer into matching parts", () => {
  const host = mountCompiledCard(
    '<span slot="title">checkout</span><span slot="description">12 nodes</span><span slot="action">ok</span><p>Body</p><span slot="footer">Restart</span>',
  );
  try {
    deepStrictEqual(host.querySelector('[data-part="card-title"]')?.textContent, "checkout");
    deepStrictEqual(host.querySelector('[data-part="card-description"]')?.textContent, "12 nodes");
    deepStrictEqual(host.querySelector('[data-part="card-action"]')?.textContent, "ok");
    deepStrictEqual(host.querySelector('[data-part="card-content"] p')?.textContent, "Body");
    deepStrictEqual(host.querySelector('[data-part="card-footer"]')?.textContent, "Restart");
  } finally {
    host.remove();
  }
});
