import { CATALOG } from "@spinjs/kit/shipped-catalog";

export { CATALOG };

export const COMPONENT_GROUPS = CATALOG.groups.map((group) => ({
  id: group.id,
  label: group.label,
  items: group.entries.map((entry) => ({
    name: entry.title,
    kind: entry.kind,
    icon: entry.icon ?? "box",
    href: entry.docsHref,
  })),
}));
