import { ACTIONS, define, uniqueId, projectSlots, attrParsers, resolveSfcProps } from "@spinjs/runtime/runtime";

import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";
import { capacity, meter } from "playground-ui/primitives";
const actions = { ...ACTIONS };
import { runAction, on, bindAttr, classOf, bindFor, bindIf, bindSpread, placeSlot, signal, effect } from "@spinjs/runtime/runtime";
export function create(actions, values, _host) {
  const parts = [];
  const frag = document.createDocumentFragment();
    { const e0 = document.createElement("div");
      bindAttr(e0, "class", () => (values.ui({
    display: "flex",
    flexDirection: "column",
    gap: values.tokens.spacing[1],
  })));
      { const e1 = document.createElement("div");
        bindAttr(e1, "class", () => (values.ui({
      display: "flex",
      alignItems: "center",
      justifyContent: "between",
      gap: values.tokens.spacing[2],
    })));
        { const e2 = document.createElement("span");
          { const t3 = document.createTextNode(""); const t3Fresh = signal(0); effect(() => { t3Fresh(); t3.data = (String((values.view.label) ?? "")); }); parts.push(() => t3Fresh(t3Fresh() + 1)); e2.appendChild(t3); }
          e1.appendChild(e2);
        }
        { const e4 = document.createElement("span");
          bindAttr(e4, "class", () => (values.capacity({ tone: values.view.tone })));
          { const t5 = document.createTextNode(""); const t5Fresh = signal(0); effect(() => { t5Fresh(); t5.data = (String((values.view.value) ?? "") + "%"); }); parts.push(() => t5Fresh(t5Fresh() + 1)); e4.appendChild(t5); }
          e1.appendChild(e4);
        }
        e0.appendChild(e1);
      }
      { const e6 = document.createElement("meter");
        bindAttr(e6, "class", () => (values.meter()));
        bindAttr(e6, "value", () => (values.view.value));
        bindAttr(e6, "min", () => (0));
        bindAttr(e6, "max", () => (100));
        bindAttr(e6, "low", () => (75));
        bindAttr(e6, "high", () => (90));
        bindAttr(e6, "optimum", () => (50));
        bindAttr(e6, "aria-label", () => (values.view.label));
        e0.appendChild(e6);
      }
      frag.appendChild(e0);
    }
  for (const u of parts) u();
  return { nodes: [...frag.childNodes], update() { for (const u of parts) u(); } };
}
/* spin-components v1 playground-capacity-meter */
define("playground-capacity-meter", { props: [...new Set([...["label","value","tone"]])], attributes: Object.assign({}, {"label": attrParsers["string"], "value": attrParsers["int"], "tone": attrParsers["string"]}), build({ el, props: hostProps, watch, consume, authored, scope }) {
  const values = {};
  const view$resolved = resolveSfcProps([{"name":"label","type":"string"},{"name":"value","type":"number"},{"name":"tone","type":"string"}], { label: "Quota", value: 0, tone: "ok" }, () => hostProps);
  const view = view$resolved;
  values["view"] = view$resolved;

  values["ui"] = ui;
  values["tokens"] = tokens;
  values["capacity"] = capacity;
  values["meter"] = meter;
  values["@@slots"] = projectSlots(el);
  const { nodes } = create(actions, values, el);
  for (const node of nodes) el.appendChild(node);
} });
export default "playground-capacity-meter";