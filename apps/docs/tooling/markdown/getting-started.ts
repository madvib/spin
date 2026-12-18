import { adoption } from "../../src/pages/docs/getting-started/adoption.ts";
import { setup } from "../../src/pages/docs/getting-started/getting-started.snippets.ts";

export function buildGettingStartedMarkdown(routePath: string): string | undefined {
  switch (routePath) {
    case "/docs/getting-started/paths":
      return adoption.map((step) => `## ${step.title}\n\n${step.text}`).join("\n\n");
    case "/docs/getting-started/install":
      return setup.flatMap((step) => [
        `## ${step.title}`,
        step.text,
        ...(step.bundlers?.map((tab) => `### ${tab.name}\n\n${tab.text}`) ?? []),
      ]).join("\n\n");
  }
}
