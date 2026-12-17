export const FRAMEWORKS = [
  { id: "solid", label: "Solid", lang: "tsx" },
  { id: "react", label: "React", lang: "tsx" },
  { id: "vue", label: "Vue", lang: "vue" },
  { id: "svelte", label: "Svelte", lang: "svelte" },
  { id: "vanilla", label: "TypeScript", lang: "ts" },
] as const;

export type PlaygroundFramework = (typeof FRAMEWORKS)[number]["id"];

export type Subject = "styles" | "primitives" | "component";

export const SUBJECTS: readonly Subject[] = ["styles", "primitives", "component"];

export const SUBJECT_LABELS: Record<Subject, string> = {
  styles: "Styles & tokens",
  primitives: "Primitives",
  component: "Spin component",
};
