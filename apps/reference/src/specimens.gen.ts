import { ui } from "@spinjs/spinnaret/runtime";

/** One demonstrated value: the spelling, and the rendered class it produced. */
export interface Specimen {
  readonly name: string;
  readonly cls: string;
}

// GENERATED — do not edit by hand. Run `bun run codegen` in apps/reference.

/** Every named text style the served themes declare. */
export const STYLES: readonly Specimen[] = [
  { name: "brand", cls: ui({ textStyle: "brand" }) },
  { name: "display", cls: ui({ textStyle: "display" }) },
  { name: "title", cls: ui({ textStyle: "title" }) },
  { name: "heading", cls: ui({ textStyle: "heading" }) },
  { name: "subtitle", cls: ui({ textStyle: "subtitle" }) },
  { name: "subtitle-emphasized", cls: ui({ textStyle: "subtitle-emphasized" }) },
  { name: "lead", cls: ui({ textStyle: "lead" }) },
  { name: "body", cls: ui({ textStyle: "body" }) },
  { name: "body-sm", cls: ui({ textStyle: "body-sm" }) },
  { name: "quote", cls: ui({ textStyle: "quote" }) },
  { name: "code", cls: ui({ textStyle: "code" }) },
  { name: "label", cls: ui({ textStyle: "label" }) },
  { name: "label-regular", cls: ui({ textStyle: "label-regular" }) },
  { name: "caption", cls: ui({ textStyle: "caption" }) },
  { name: "overline", cls: ui({ textStyle: "overline" }) },
  { name: "body-emphasized", cls: ui({ textStyle: "body-emphasized" }) },
  { name: "caption-emphasized", cls: ui({ textStyle: "caption-emphasized" }) },
];
