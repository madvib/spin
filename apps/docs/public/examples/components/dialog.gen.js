import { ACTIONS, define, uniqueId, projectSlots, attrParsers, resolveSfcProps } from "@spinjs/runtime/runtime";

import { icon } from "playground-ui/icons";
import { button, dialog as dialogPrimitive } from "playground-ui/primitives";
import { dialog } from "@spinjs/runtime/dialog";
const actions = { ...ACTIONS };
const bridgeId = (el, tag, name) => el.id !== "" ? `${el.id}:${name}` : uniqueId(`${tag}-${name}`);
import { runAction, on, bindAttr, classOf, bindFor, bindIf, bindSpread, placeSlot, signal, effect } from "@spinjs/runtime/runtime";
export function create(actions, values, _host) {
  const parts = [];
  const frag = document.createDocumentFragment();
    { const e0 = document.createElement("button");
      parts.push(bindSpread(e0, () => (values.ctl.Trigger({ base: values.button({ tone: "danger" }) }))));
      { const t1 = document.createTextNode(""); const t1Fresh = signal(0); effect(() => { t1Fresh(); t1.data = (String((values.view.trigger) ?? "")); }); parts.push(() => t1Fresh(t1Fresh() + 1)); e0.appendChild(t1); }
      frag.appendChild(e0);
    }
    { const e2 = document.createElement("dialog");
      parts.push(bindSpread(e2, () => (values.ctl.Content({ base: values.dialogPrimitive().root }))));
      { const e3 = document.createElement("div");
        bindAttr(e3, "class", () => (values.dialogPrimitive().header));
        { const e4 = document.createElement("h2");
          parts.push(bindSpread(e4, () => (values.ctl.Title({ base: values.dialogPrimitive().title }))));
          { const t5 = document.createTextNode(""); const t5Fresh = signal(0); effect(() => { t5Fresh(); t5.data = (String((values.view.title) ?? "")); }); parts.push(() => t5Fresh(t5Fresh() + 1)); e4.appendChild(t5); }
          e3.appendChild(e4);
        }
        { const e6 = document.createElement("span");
          bindAttr(e6, "class", () => (values.dialogPrimitive().action));
          { const e7 = document.createElement("button");
            parts.push(bindSpread(e7, () => (values.ctl.Close({ base: values.button({ tone: "ghost", size: "icon" }) }))));
            { const e8 = document.createElement("span");
              e8.setAttribute("aria-hidden", "true");
              bindAttr(e8, "class", () => (values.icon("close")));
              e7.appendChild(e8);
            }
            e6.appendChild(e7);
          }
          e3.appendChild(e6);
        }
        e2.appendChild(e3);
      }
      { const e9 = document.createElement("div");
        bindAttr(e9, "class", () => (values.dialogPrimitive().content));
        { const e10 = document.createElement("p");
          bindAttr(e10, "class", () => (values.dialogPrimitive().description));
          { const t11 = document.createTextNode(""); const t11Fresh = signal(0); effect(() => { t11Fresh(); t11.data = (String((values.view.description) ?? "")); }); parts.push(() => t11Fresh(t11Fresh() + 1)); e10.appendChild(t11); }
          e9.appendChild(e10);
        }
        e2.appendChild(e9);
      }
      { const e12 = document.createElement("form");
        e12.setAttribute("method", "dialog");
        bindAttr(e12, "class", () => (values.dialogPrimitive().footer));
        { const e13 = document.createElement("button");
          e13.setAttribute("type", "submit");
          e13.setAttribute("value", "cancel");
          bindAttr(e13, "class", () => (values.button({ tone: "secondary" })));
          { const t = document.createTextNode("Cancel"); e13.appendChild(t); }
          e12.appendChild(e13);
        }
        { const e14 = document.createElement("button");
          e14.setAttribute("type", "submit");
          e14.setAttribute("value", "confirm");
          bindAttr(e14, "class", () => (values.button({ tone: "danger" })));
          { const t15 = document.createTextNode(""); const t15Fresh = signal(0); effect(() => { t15Fresh(); t15.data = (String((values.view.confirm) ?? "")); }); parts.push(() => t15Fresh(t15Fresh() + 1)); e14.appendChild(t15); }
          e12.appendChild(e14);
        }
        e2.appendChild(e12);
      }
      frag.appendChild(e2);
    }
  for (const u of parts) u();
  return { nodes: [...frag.childNodes], update() { for (const u of parts) u(); } };
}
/* spin-components v1 playground-dialog */
define("playground-dialog", { props: [...new Set([...(dialog.fields ?? []), ...["title","description","trigger","confirm"]])], attributes: Object.assign({}, dialog.attributes ?? {}, {"title": attrParsers["string"], "description": attrParsers["string"], "trigger": attrParsers["string"], "confirm": attrParsers["string"]}), build({ el, props: hostProps, watch, consume, authored, scope }) {
  const values = {};
  const view$resolved = resolveSfcProps([{"name":"title","type":"string"},{"name":"description","type":"string"},{"name":"trigger","type":"string"},{"name":"confirm","type":"string"}], {
  title: "Delete this workspace?",
  description: "Deployments and settings are removed permanently.",
  trigger: "Delete workspace",
  confirm: "Delete workspace",
}, () => hostProps);
  const view = view$resolved;
  values["view"] = view$resolved;

  const ctlBridgeEvents = Object.fromEntries(Object.entries(dialog.events ?? {}).map(([eventName, contract]) => [contract.on, (details) => { el.dispatchEvent(new CustomEvent(eventName, { detail: contract.detail(details), bubbles: true })); }]));
  const ctlBridgeScript = {};
  const ctlBridgeProps = () => { const p = { ...ctlBridgeScript }; for (const k of dialog.elementProps ?? []) { const v = hostProps[k]; if (v !== undefined) p[k] = v; } Object.assign(p, ctlBridgeEvents); delete p["@@resolve"]; delete p["@@slots"]; p["@@authored"] = (name) => authored(name) || name in ctlBridgeScript; return p; };
  const ctlBridge = watch(dialog, () => dialog.createBridge(ctlBridgeProps, () => el, bridgeId(el, "playground-dialog", "ctl")), "ctl");
  values["ctl"] = ctlBridge.api;
  for (const command of dialog.commands ?? []) el[command] = (...args) => ctlBridge.api[command](...args);

  values["icon"] = icon;
  values["button"] = button;
  values["dialogPrimitive"] = dialogPrimitive;
  values["dialog"] = dialog;
  values["@@slots"] = projectSlots(el);
  const { nodes } = create(actions, values, el);
  for (const node of nodes) el.appendChild(node);
} });
export default "playground-dialog";