<script lang="ts">
import { button } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    { value: "overview", label: "Overview", content: "Fleet health at a glance." },
    { value: "analytics", label: "Analytics", content: "Traffic and conversion." },
    { value: "reports", label: "Reports", content: "Scheduled exports." },
    { value: "team", label: "Team", content: "Members and roles." },
  ],
  defaultValue: "overview",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.xl, flexDirection: "column", gap: tokens.spacing[6] }) })}>
 <div {...tabList.List({ base: ui({ display: "flex", gap: tokens.spacing[2], maxWidth: "full", overflowX: "auto" }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ borderRadius: tokens.radius.md, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2], textStyle: "body-emphasized", transitionProperty: "colors" })}`,
     selected: ui({ backgroundColor: tokens.color.surface, boxShadow: tokens.shadow.sm }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <div {...tabList.Content(row, { base: ui({ display: "grid", gap: tokens.spacing[6] }) })}>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "overview"}>
    <div class={ui({ display: "grid", gridTemplateColumns: 3, gap: tokens.spacing[4] })}>
     <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Active users</span>
      <div class={ui({ textStyle: "title" })}>12,480</div>
     </div>
     <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Conversion</span>
      <div class={ui({ textStyle: "title" })}>3.2%</div>
     </div>
     <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Revenue</span>
      <div class={ui({ textStyle: "title" })}>$48.2k</div>
     </div>
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6] })}>
     <span class={ui({ textStyle: "body-emphasized" })}>Traffic over 7 days</span>
     <div class={ui({ marginTop: tokens.spacing[4], display: "flex", alignItems: "end", gap: tokens.spacing[2] })} style="height: 8rem;">
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 60%;"></div>
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 75%;"></div>
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 50%;"></div>
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 90%;"></div>
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 65%;"></div>
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 80%;"></div>
      <div class={ui({ width: "full", borderRadius: tokens.radius.md, backgroundColor: tokens.color.primary })} style="height: 70%;"></div>
     </div>
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "analytics"}>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6] })}>
     <span class={ui({ textStyle: "body-emphasized" })}>Top pages</span>
     <ul class={ui({ display: "grid", gap: tokens.spacing[2] })}>
      <li class={ui({ display: "flex", alignItems: "center", justifyContent: "between" })}><span>/pricing</span><span class={ui({ color: tokens.color.text_muted })}>4,210</span></li>
      <li class={ui({ display: "flex", alignItems: "center", justifyContent: "between" })}><span>/docs</span><span class={ui({ color: tokens.color.text_muted })}>3,880</span></li>
      <li class={ui({ display: "flex", alignItems: "center", justifyContent: "between" })}><span>/blog</span><span class={ui({ color: tokens.color.text_muted })}>2,104</span></li>
     </ul>
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6] })}>
     <span class={ui({ textStyle: "body-emphasized" })}>Devices</span>
     <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", textStyle: "body" })}><span>Desktop</span><span class={ui({ color: tokens.color.text_muted })}>62%</span></div>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", textStyle: "body" })}><span>Mobile</span><span class={ui({ color: tokens.color.text_muted })}>31%</span></div>
      <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", textStyle: "body" })}><span>Tablet</span><span class={ui({ color: tokens.color.text_muted })}>7%</span></div>
     </div>
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "reports"}>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6] })}>
     <span class={ui({ textStyle: "body-emphasized" })}>Scheduled reports</span>
     <ul class={ui({ display: "grid", gap: tokens.spacing[3] })}>
      <li class={ui({ display: "flex", alignItems: "center", justifyContent: "between" })}>
       <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
        <span class={ui({ textStyle: "label" })}>Weekly revenue</span>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Every Monday, 09:00</span>
       </div>
       <button class={button({ tone: "secondary", size: "sm" })}>Edit</button>
      </li>
      <li class={ui({ display: "flex", alignItems: "center", justifyContent: "between" })}>
       <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
        <span class={ui({ textStyle: "label" })}>Monthly active users</span>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>First of month</span>
       </div>
       <button class={button({ tone: "secondary", size: "sm" })}>Edit</button>
      </li>
     </ul>
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "team"}>
    <div class={ui({ display: "grid", gap: tokens.spacing[3], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[6] })}>
     <span class={ui({ textStyle: "body-emphasized" })}>Members</span>
     <ul class={ui({ display: "grid", gap: tokens.spacing[3] })}>
      <li class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
       <span class={ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.text, textStyle: "label", color: tokens.color.surface })}>AL</span>
       <div class={ui({ display: "grid", gap: 0 })}>
        <span class={ui({ textStyle: "label" })}>Ada Lovelace</span>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Owner</span>
       </div>
      </li>
      <li class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[3] })}>
       <span class={ui({ display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "label" })}>TG</span>
       <div class={ui({ display: "grid", gap: 0 })}>
        <span class={ui({ textStyle: "label" })}>Tomas G.</span>
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Editor</span>
       </div>
      </li>
     </ul>
    </div>
   </div>
  </div>
 </template>
</div>
