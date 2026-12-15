export type Subject = "styles" | "primitives" | "component";

export const SUBJECTS: readonly Subject[] = ["styles", "primitives", "component"];

export const SUBJECT_LABELS: Record<Subject, string> = {
  styles: "Styles & tokens",
  primitives: "Primitives",
  component: "Spin component",
};
