import { resolve } from "node:path";
import { writeProjectBrandTypes } from "@spinjs/server/project";

await Promise.all(["docs", "studio", "reference"].map((app) =>
  writeProjectBrandTypes(resolve(import.meta.dir, "../apps", app)),
));
