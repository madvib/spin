<script lang="ts">
import { checkbox } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    { value: "board", label: "Board", content: "Kanban columns." },
    { value: "list", label: "List", content: "Task list." },
    { value: "calendar", label: "Calendar", content: "Schedule." },
    { value: "files", label: "Files", content: "Attachments." },
  ],
  defaultValue: "board",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.xl, flexDirection: "column", gap: tokens.spacing[6] }) })}>
 <div {...tabList.List({ base: ui({ display: "flex", gap: tokens.spacing[1], maxWidth: "full", overflowX: "auto", borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1] }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "body-emphasized", transitionProperty: "colors" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <div {...tabList.Content(row, { base: ui({ display: "grid", gap: tokens.spacing[6] }) })}>
   <div class={ui({ display: "grid", gridTemplateColumns: 3, gap: tokens.spacing[4] })} show={row.value === "board"}>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "label" })}>To do</span>
     <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
      <div class={ui({ borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.spacing[3], textStyle: "body" })}>Draft release notes</div>
      <div class={ui({ borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.spacing[3], textStyle: "body" })}>Review PR #482</div>
     </div>
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "label" })}>In progress</span>
     <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
      <div class={ui({ borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.spacing[3], textStyle: "body" })}>Migrate auth module</div>
     </div>
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "label" })}>Done</span>
     <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
      <div class={ui({ borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface, padding: tokens.spacing[3], textStyle: "body" })}>Ship v0.9</div>
     </div>
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[2] })} show={row.value === "list"}>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
     <input type="checkbox" class={checkbox({})} />
     <span class={ui({ textStyle: "body" })}>Draft release notes</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
     <input type="checkbox" checked class={checkbox({})} />
     <span class={ui({ textStyle: "body", textDecorationLine: "line-through" })}>Ship v0.9</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3] })}>
     <input type="checkbox" class={checkbox({})} />
     <span class={ui({ textStyle: "body" })}>Migrate auth module</span>
    </div>
   </div>
   <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6] })} show={row.value === "calendar"}>
    <span class={ui({ textStyle: "body-emphasized" })}>October 2026</span>
    <div class={ui({ display: "grid", gridTemplateColumns: 7, gap: tokens.spacing[1], textAlign: "center", textStyle: "body", color: tokens.color.text_muted })}>
     <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
    </div>
    <div class={ui({ marginTop: tokens.spacing[2], display: "grid", gridTemplateColumns: 7, gap: tokens.spacing[1], textAlign: "center", textStyle: "body" })}>
     <span class={ui({ borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary, color: tokens.color.on_primary })}>15</span>
     <span>16</span><span>17</span><span>18</span><span>19</span><span>20</span><span>21</span>
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[3] })} show={row.value === "files"}>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "body" })}>spec.md</span>
     <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>12 KB</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "body" })}>design.fig</span>
     <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>4.1 MB</span>
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "body" })}>release.zip</span>
     <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>88 MB</span>
    </div>
   </div>
  </div>
 </template>
</div>
