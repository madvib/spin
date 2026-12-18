<script lang="ts">
import { button, checkbox, field } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { tabs } from "@spinjs/spin/machines";

const tabList = tabs({
  items: [
    { value: "account", label: "Account", content: "Profile, email, and handle." },
    { value: "notifications", label: "Notifications", content: "Email and push preferences." },
    { value: "security", label: "Security", content: "Password and two-factor." },
    { value: "billing", label: "Billing", content: "Plan and payment method." },
  ],
  defaultValue: "account",
});
</script>

<div {...tabList.Root({ base: ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: tokens.breakpoint.xl, flexDirection: "column", gap: tokens.spacing[6] }) })}>
 <div {...tabList.List({ base: ui({ display: "flex", maxWidth: "full", overflowX: "auto", gap: tokens.spacing[1], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border }) })}>
  <template for={tabList.items} as={row} key={row.value}>
   <button
    {...tabList.Trigger(row, {
     base: `${ui({ paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[3], textStyle: "body-emphasized", transitionProperty: "colors" })}`,
     selected: ui({ borderBottomWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.primary }),
     notSelected: ui({ color: tokens.color.text_muted }),
    })}
   >{row.label}</button>
  </template>
 </div>
 <template for={tabList.items} as={row} key={row.value}>
  <div {...tabList.Content(row, { base: ui({ display: "grid", gap: tokens.spacing[6] }) })}>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "account"}>
    <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
     <label class={ui({ display: "flex", gap: tokens.spacing[1], textStyle: "label" })}>Display name</label>
     <input type="text" value="Ada Lovelace" class={field({})} />
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
     <label class={ui({ display: "flex", gap: tokens.spacing[1], textStyle: "label" })}>Email</label>
     <input type="email" value="ada@spinjs.dev" class={field({})} />
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <span class={ui({ textStyle: "body-emphasized" })}>Public profile</span>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Show your profile to everyone.</span>
     </div>
     <input type="checkbox" checked class={checkbox({})} />
    </div>
    <button class={`${button({ tone: "primary" })} ${ui({ width: "fit" })}`}>Save changes</button>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "notifications"}>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <span class={ui({ textStyle: "body-emphasized" })}>Email digest</span>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Weekly summary of activity.</span>
     </div>
     <input type="checkbox" checked class={checkbox({})} />
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <span class={ui({ textStyle: "body-emphasized" })}>Push notifications</span>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Real-time alerts on your devices.</span>
     </div>
     <input type="checkbox" class={checkbox({})} />
    </div>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <span class={ui({ textStyle: "body-emphasized" })}>Mention alerts</span>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>When someone mentions you.</span>
     </div>
     <input type="checkbox" checked class={checkbox({})} />
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "security"}>
    <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
     <label class={ui({ display: "flex", gap: tokens.spacing[1], textStyle: "label" })}>Current password</label>
     <input type="password" class={field({})} />
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
     <label class={ui({ display: "flex", gap: tokens.spacing[1], textStyle: "label" })}>New password</label>
     <input type="password" class={field({})} />
    </div>
    <button class={`${button({ tone: "primary" })} ${ui({ width: "fit" })}`}>Update password</button>
    <div class={ui({ borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <span class={ui({ textStyle: "body-emphasized" })}>Two-factor authentication</span>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Add an authenticator app.</span>
     </div>
     <button class={`${button({ tone: "secondary", size: "sm" })} ${ui({ marginTop: tokens.spacing[3], width: "fit" })}`}>Enable</button>
    </div>
   </div>
   <div class={ui({ display: "grid", gap: tokens.spacing[4] })} show={row.value === "billing"}>
    <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
      <span class={ui({ textStyle: "body-emphasized" })}>Current plan</span>
      <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Pro — $24 / month</span>
     </div>
     <button class={button({ tone: "secondary", size: "sm" })}>Change plan</button>
    </div>
    <div class={ui({ display: "grid", gap: tokens.spacing[1], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4] })}>
     <span class={ui({ textStyle: "body-emphasized" })}>Payment method</span>
     <p class={ui({ color: tokens.color.text_muted })}>Visa ending 4242, expires 08/27.</p>
    </div>
   </div>
  </div>
 </template>
</div>
