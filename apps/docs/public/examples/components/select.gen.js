import { ACTIONS, define, uniqueId, projectSlots, attrParsers, resolveSfcProps } from "@spinjs/runtime/runtime";

import { icon } from "playground-ui/icons";
import { button, field, hide, label, panel } from "playground-ui/primitives";
import { cx, min, pct, ui, vh } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";
import { select } from "@spinjs/runtime/select";
const actions = { ...ACTIONS };
const bridgeId = (el, tag, name) => el.id !== "" ? `${el.id}:${name}` : uniqueId(`${tag}-${name}`);
import { runAction, on, bindAttr, classOf, bindFor, bindIf, bindSpread, placeSlot, signal, effect } from "@spinjs/runtime/runtime";
export function create(actions, values, _host) {
  const parts = [];
  const frag = document.createDocumentFragment();
    { const e0 = document.createElement("div");
      parts.push(bindSpread(e0, () => (values.s.Root({ base: values.ui({ position: "relative", width: "full", maxWidth: "full" }) }))));
      { const e1 = document.createElement("label");
        parts.push(bindSpread(e1, () => (values.s.Label({
    base: `${values.label()} ${values.ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: values.tokens.motion.duration.fast, transitionTimingFunction: values.tokens.motion.easing.decelerate })}`,
    disabled: values.ui({ opacity: 0.5 }),
  }))));
        { const t2 = document.createTextNode(""); const t2Fresh = signal(0); effect(() => { t2Fresh(); t2.data = (String((values.view.label) ?? "")); }); parts.push(() => t2Fresh(t2Fresh() + 1)); e1.appendChild(t2); }
        e0.appendChild(e1);
      }
      { const e3 = document.createElement("div");
        parts.push(bindSpread(e3, () => (values.s.Control({ base: values.ui({ display: "flex", alignItems: "center", gap: values.tokens.spacing[1] }) }))));
        { const e4 = document.createElement("button");
          parts.push(bindSpread(e4, () => (values.s.Trigger({
      base: values.cx(values.field(), values.ui({ display: "flex", flex: 1, alignItems: "center", gap: values.tokens.spacing[2], cursor: "pointer" })),
      open: values.ui({ borderColor: values.tokens.color.focus_ring }),
      disabled: values.ui({ opacity: 0.5, cursor: "not-allowed" }),
    }))));
          { const e5 = document.createElement("span");
            parts.push(bindSpread(e5, () => (values.s.ValueText({
        base: values.ui({ minWidth: 0, flex: 1, overflowWrap: "anywhere", textAlign: "start" }),
        placeholder: values.ui({ color: values.tokens.color.text_muted }),
      }))));
            { const t6 = document.createTextNode(""); const t6Fresh = signal(0); effect(() => { t6Fresh(); t6.data = (String((values.s.valueAsString || "Choose a region") ?? "")); }); parts.push(() => t6Fresh(t6Fresh() + 1)); e5.appendChild(t6); }
            e4.appendChild(e5);
          }
          { const e7 = document.createElement("span");
            parts.push(bindSpread(e7, () => (values.s.TriggerIndicator({
        base: values.ui({ flexShrink: 0, color: values.tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: values.tokens.motion.duration.fast, transitionTimingFunction: values.tokens.motion.easing.decelerate }),
        open: values.ui({ rotate: 180 }),
      }))));
            { const e8 = document.createElement("span");
              bindAttr(e8, "class", () => (`${values.icon("chevron-down", { size: "sm" })} ${values.ui({ textStyle: "caption" })}`));
              e8.setAttribute("aria-hidden", "true");
              e7.appendChild(e8);
            }
            e4.appendChild(e7);
          }
          e3.appendChild(e4);
        }
        { const e9 = document.createElement("button");
          parts.push(bindSpread(e9, () => (values.s.ClearTrigger({
      base: values.cx(values.button({ tone: "ghost", size: "sm" }), values.ui({ width: values.tokens.height.control_sm, flexShrink: 0, paddingInline: 0, color: values.tokens.color.text_muted })),
    }))));
          { const e10 = document.createElement("span");
            bindAttr(e10, "class", () => (values.icon("close", { size: "sm" })));
            e10.setAttribute("aria-hidden", "true");
            e9.appendChild(e10);
          }
          e3.appendChild(e9);
        }
        e0.appendChild(e3);
      }
      { const e11 = document.createElement("div");
        parts.push(bindSpread(e11, () => (values.s.Positioner({
    base: values.ui({ position: "absolute", zIndex: values.tokens.z_index.dropdown, insetInlineStart: 0, insetBlockStart: values.pct(100), marginTop: values.tokens.spacing[1], width: "full" }),
  }))));
        { const e12 = document.createElement("div");
          parts.push(bindSpread(e12, () => (values.s.Content({ base: values.cx(values.panel().root, values.ui({ maxHeight: values.min(values.tokens.spacing[56], values.vh(50)), overflowY: "auto", overscrollBehavior: "contain" })) }))));
          { const e13 = document.createElement("div");
            parts.push(bindSpread(e13, () => (values.s.List({ base: values.panel().list }))));
            { const l14 = document.createComment("for"); e13.appendChild(l14);
              const viewl14 = bindFor({ anchor: l14,
                items: () => ((values.s.getRows()) ?? []),
                key: (item, i) => (item.value),
                render: (item, i) => {
                  let row = item;
                  const rowParts = [];
                  const frag = document.createDocumentFragment();
                  { const e15 = document.createElement("div");
                    rowParts.push(bindSpread(e15, () => (values.s.Item(row, {
            base: values.ui({ display: "flex", cursor: "default", alignItems: "center", gap: values.tokens.spacing[2], textStyle: "body-sm" }),
            disabled: values.ui({ opacity: 0.5 }),
          }))));
                    { const e16 = document.createElement("span");
                      rowParts.push(bindSpread(e16, () => (values.s.ItemText(row, { base: values.ui({ minWidth: 0, flex: 1 }) }))));
                      { const t17 = document.createTextNode(""); const t17Fresh = signal(0); effect(() => { t17Fresh(); t17.data = (String((row.label) ?? "")); }); rowParts.push(() => t17Fresh(t17Fresh() + 1)); e16.appendChild(t17); }
                      e15.appendChild(e16);
                    }
                    { const e18 = document.createElement("span");
                      rowParts.push(bindSpread(e18, () => (values.s.ItemIndicator(row, {
              base: values.ui({ flexShrink: 0, color: values.tokens.color.primary, opacity: 0, transitionProperty: ["opacity"], transitionDuration: values.tokens.motion.duration.fast, transitionTimingFunction: values.tokens.motion.easing.decelerate }),
              selected: values.ui({ opacity: 1 }),
            }))));
                      { const e19 = document.createElement("span");
                        bindAttr(e19, "class", () => (`${values.icon("check", { size: "sm" })} ${values.ui({ textStyle: "caption" })}`));
                        e19.setAttribute("aria-hidden", "true");
                        e18.appendChild(e19);
                      }
                      e15.appendChild(e18);
                    }
                    frag.appendChild(e15);
                  }
                  return { nodes: [...frag.childNodes], update(item) { row = item; for (const u of rowParts) u(); } };
                }});
            }
            e12.appendChild(e13);
          }
          e11.appendChild(e12);
        }
        e0.appendChild(e11);
      }
      { const e20 = document.createElement("select");
        e20.setAttribute("aria-hidden", "true");
        parts.push(bindSpread(e20, () => (values.s.HiddenSelect({ base: values.hide() }))));
        e0.appendChild(e20);
      }
      frag.appendChild(e0);
    }
  for (const u of parts) u();
  return { nodes: [...frag.childNodes], update() { for (const u of parts) u(); } };
}
/* spin-components v1 playground-select */
define("playground-select", { props: [...new Set([...(select.fields ?? []), ...["label"]])], attributes: Object.assign({}, select.attributes ?? {}, {"label": attrParsers["string"]}), build({ el, props: hostProps, watch, consume, authored, scope }) {
  const values = {};
  const view$resolved = resolveSfcProps([{"name":"label","type":"string"}], { label: "Region" }, () => hostProps);
  const view = view$resolved;
  values["view"] = view$resolved;

  const sBridgeEvents = Object.fromEntries(Object.entries(select.events ?? {}).map(([eventName, contract]) => [contract.on, (details) => { el.dispatchEvent(new CustomEvent(eventName, { detail: contract.detail(details), bubbles: true })); }]));
  const sBridgeScript = {
  items: [
    { value: "eu-west-1", label: "eu-west-1" },
    { value: "us-east-1", label: "us-east-1" },
    { value: "ap-south-1", label: "ap-south-1" },
  ],
};
  const sBridgeProps = () => { const p = { ...sBridgeScript }; for (const k of select.elementProps ?? []) { const v = hostProps[k]; if (v !== undefined) p[k] = v; } Object.assign(p, sBridgeEvents); delete p["@@resolve"]; delete p["@@slots"]; p["@@authored"] = (name) => authored(name) || name in sBridgeScript; return p; };
  const sBridge = watch(select, () => select.createBridge(sBridgeProps, () => el, bridgeId(el, "playground-select", "s")), "s");
  values["s"] = sBridge.api;
  for (const command of select.commands ?? []) el[command] = (...args) => sBridge.api[command](...args);

  values["icon"] = icon;
  values["button"] = button;
  values["field"] = field;
  values["hide"] = hide;
  values["label"] = label;
  values["panel"] = panel;
  values["cx"] = cx;
  values["min"] = min;
  values["pct"] = pct;
  values["ui"] = ui;
  values["vh"] = vh;
  values["tokens"] = tokens;
  values["select"] = select;
  values["@@slots"] = projectSlots(el);
  const { nodes } = create(actions, values, el);
  for (const node of nodes) el.appendChild(node);
} });
export default "playground-select";