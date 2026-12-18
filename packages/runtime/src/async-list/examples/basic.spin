<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, field } from "@spinjs/spin/primitives";
import { flex, scale, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { asyncList } from "@spinjs/spin/machines";

const alist = asyncList({
  initialItems: [
    { value: "ada", label: "Ada Lovelace" },
    { value: "grace", label: "Grace Hopper" },
    { value: "margaret", label: "Margaret Hamilton" },
  ],
  load: async ({ filterText }) => {
    await new Promise((r) => setTimeout(r, 150));
    const all = [
      { value: "ada", label: "Ada Lovelace" },
      { value: "grace", label: "Grace Hopper" },
      { value: "margaret", label: "Margaret Hamilton" },
    ];
    const q = filterText.trim().toLowerCase();
    const items = q === "" ? all : all.filter((item) => item.label.toLowerCase().includes(q));
    return { items, cursor: null };
  },
  sortFn: ({ items, descriptor }) => {
    const sorted = [...items].sort((a, b) => {
      const la = typeof a === "object" && a !== null && "label" in a ? String(a.label) : "";
      const lb = typeof b === "object" && b !== null && "label" in b ? String(b.label) : "";
      return la.localeCompare(lb);
    });
    if (descriptor !== undefined && descriptor.direction === "descending") {
      sorted.reverse();
    }
    return { items: sorted };
  },
});
</script>
<div {...alist.Root({ base: ui({ width: tokens.spacing[64], maxWidth: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[2], display: "grid", gap: tokens.spacing[2] })}>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] })}>
      <button
        aria-label="Sort ascending"
        {...alist.SortTrigger({ column: "name", direction: "ascending" }, {
          base: button({ tone: "secondary", size: "sm" }),
        })}
      ><span aria-hidden="true">A</span><span class={`${icon("arrow-right", { size: "sm" })} ${ui({ textStyle: "caption", width: tokens.spacing[3], height: tokens.spacing[3] })}`} aria-hidden="true"></span><span aria-hidden="true">Z</span></button>
      <button
        aria-label="Sort descending"
        {...alist.SortTrigger({ column: "name", direction: "descending" }, {
          base: button({ tone: "secondary", size: "sm" }),
        })}
      ><span aria-hidden="true">Z</span><span class={`${icon("arrow-right", { size: "sm" })} ${ui({ textStyle: "caption", width: tokens.spacing[3], height: tokens.spacing[3] })}`} aria-hidden="true"></span><span aria-hidden="true">A</span></button>
    </div>
    <div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[2] })}>
      <input
        aria-label="Filter"
        {...alist.FilterInput({ base: `${field({ size: "sm" })} ${ui({ flex: flex(1, 1, tokens.spacing[24]), minWidth: 0, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}` })}
      />
      <button
        {...alist.ClearFilter({
          base: `${button({ tone: "subtle", size: "sm" })} ${ui({ flexShrink: 0 })}`,
          filled: ui({ display: "inline-flex" }),
        })}
      >Clear</button>
      <button
        {...alist.Reload({
          base: `${button({ tone: "secondary", size: "sm" })} ${ui({ flexShrink: 0 })}`,
          loading: ui({ color: tokens.color.primary }),
        })}
      >Reload</button>
    </div>
  </div>

  <div
    {...alist.List({
      base: ui({ position: "relative", maxHeight: tokens.spacing[60], overflowY: "auto", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.sm, transitionProperty: ["box-shadow"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    })}
  >
    <div class={ui({ position: "relative", padding: tokens.spacing[1] })}>
      <div
        {...alist.Progress({
          base: ui({ pointerEvents: "none", position: "absolute", insetInline: 0, top: 0, height: tokens.spacing[1], transformOrigin: "left", scale: scale(0, 1), borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, transitionProperty: ["transform", "translate", "scale", "rotate"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
          loading: ui({ scale: scale(1, 1) }),
          sorting: ui({ scale: scale(1, 1) }),
        })}
      ></div>
      <template for={alist.getRows()} as={row} key={row.value}>
        <div
          {...alist.Item(row, {
            base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
          })}
        >
          <span class={ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}>{row.label}</span>
          <span class={ui({ textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{row.value}</span>
        </div>
      </template>
      <span
        {...alist.Empty({
          base: ui({ paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[6], textAlign: "center", textStyle: "body", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
          empty: ui({ display: "block" }),
          notEmpty: ui({ display: "none" }),
        })}>Nothing loaded yet</span>
      <div {...alist.Sentinel({ base: ui({ height: 1 }) })}></div>
    </div>
  </div>

  <div class={ui({ marginTop: tokens.spacing[2], display: "flex", justifyContent: "center" })}>
    <button
      {...alist.LoadMore({
        base: button({ tone: "secondary", size: "sm" }),
        more: ui({ display: "inline-flex" }),
      })}
    >Load more</button>
  </div>

  <div
    {...alist.Error({
      base: ui({ marginTop: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      error: ui({ display: "block" }),
      idle: ui({ display: "none" }),
    })}
  >Something went wrong.</div>
</div>
