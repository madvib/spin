/**
 * The primitive taxonomy: six purposes, closed.
 *
 * This files primitives by what they are for (scaffolding, search), not
 * where the docs rail files them (navigation also weighs interaction
 * pattern). A category without a primitive is a promise without a
 * product; a primitive without a category is unfindable.
 */
export type PrimitiveCategory =
  | "actions"
  | "containers"
  | "display"
  | "feedback"
  | "inputs"
  | "typography";

export interface CategorySeed {
  readonly label: string;
  readonly blurb: string;
}

export const PRIMITIVE_CATEGORIES: Record<PrimitiveCategory, CategorySeed> = {
  actions: { label: "Actions", blurb: "Controls that do something." },
  containers: { label: "Containers", blurb: "Boxes that hold content." },
  display: { label: "Display", blurb: "Readouts that show values." },
  feedback: { label: "Feedback", blurb: "Status that reports back." },
  inputs: { label: "Inputs", blurb: "Controls that take values." },
  typography: { label: "Typography", blurb: "Long-form text and its friends." },
};
