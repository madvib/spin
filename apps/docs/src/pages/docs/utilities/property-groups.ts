import { FAMILIES } from "@spinjs/spinnaret/catalog";
import { propsFor, RECIPE_SECTIONS } from "@spinjs/spinnaret/organization";

export const propertyGroups = RECIPE_SECTIONS.map((section) => ({
  id: section.id,
  title: section.title,
  blurb: section.blurb,
  properties: propsFor(section, FAMILIES),
}));
