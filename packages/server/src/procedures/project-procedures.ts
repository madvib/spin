/**
 * The project procedures: transport over `@spinjs/project`.
 *
 * Handlers resolve a root per call (`rootFor`); the logic lives in the
 * project module. There is no filesystem here.
 */

import { implement } from "@orpc/server";
import {
  createBrand,
  forgetDiskDocument,
  getBrand,
  installProjectSkills,
  noteDiskDocument,
  projectService,
  projectSkillStatus,
  renameBrand,
  seedPrimitiveReexports,
  setBrandDesignLanguage,
  setBrandPalette,
  setBrandType,
} from "../project/index.ts";
import { projectContract } from "./project-contract.ts";

let projectRoot: string | undefined;

/** The project a daemon serves by default, set when the daemon starts. */
export function setProjectRoot(root: string): void {
  projectRoot = root;
}

/**
 * The root a call is about: the one it names, or the daemon's.
 *
 * Exported for the other procedure families that serve project data.
 */
export function rootFor(input: { readonly root?: string }): string {
  if (input.root !== undefined) return input.root;
  if (projectRoot === undefined) {
    throw new Error(
      "project procedures need a root: the daemon was started without one",
    );
  }
  return projectRoot;
}

/** An unknown thrown value as a wire `error` string. */
const errorText = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

/**
 * Run a mutation, answering a throw on the wire's `error` channel instead of
 * as a transport failure. `fallback` shapes the failure for outputs that
 * carry more than `error`.
 */
async function errored<T extends { readonly error: string | null }>(
  run: () => Promise<T>,
  fallback: (error: string) => T = (error) => ({ error }) as T,
): Promise<T> {
  try {
    return await run();
  } catch (err) {
    return fallback(errorText(err));
  }
}

/** The given fields with absent optionals removed, so callees see no key. */
function defined<T extends Record<string, unknown>>(fields: T): T {
  for (const key of Object.keys(fields)) {
    if (fields[key] === undefined) delete fields[key];
  }
  return fields;
}

const os = implement(projectContract);

export const projectRouter = os.router({
  project: {
    detect: os.project.detect.handler(({ input }) =>
      projectService.detect(input.root)
    ),

    current: os.project.current.handler(() =>
      projectService.current(rootFor({}))
    ),

    init: os.project.init.handler(({ input }) =>
      errored(() => projectService.init(input))
    ),

    seedPrimitives: os.project.seedPrimitives.handler(({ input }) =>
      errored(() =>
        seedPrimitiveReexports(
          input.root,
          input.names,
          ...(input.themesDir === undefined ? [] : [input.themesDir]),
        )
      )
    ),

    brand: {
      create: os.project.brand.create.handler(({ input }) =>
        errored(() =>
          createBrand(
            defined({
              root: input.root,
              name: input.name,
              description: input.description,
              themesDir: input.themesDir,
            }),
          )
        )
      ),

      setDesignLanguage: os.project.brand.setDesignLanguage.handler(({ input }) =>
        errored(() =>
          setBrandDesignLanguage(input.root, input.brand, input.language, input.themesDir)
        )
      ),

      setPalette: os.project.brand.setPalette.handler(({ input }) =>
        errored(() =>
          setBrandPalette(
            input.root,
            input.brand,
            defined({ primary: input.primary, neutral: input.neutral }),
            input.themesDir,
          )
        )
      ),

      setType: os.project.brand.setType.handler(({ input }) =>
        errored(() =>
          setBrandType(
            input.root,
            input.brand,
            defined({
              display: input.display,
              body: input.body,
              mono: input.mono,
              suggestion: input.suggestion,
              icons: input.icons,
              stroke: input.stroke,
            }),
            input.themesDir,
          )
        )
      ),

      get: os.project.brand.get.handler(({ input }) =>
        getBrand(input.root, input.brand, input.themesDir)
      ),

      rename: os.project.brand.rename.handler(({ input }) =>
        errored(() => renameBrand(input.root, input.brand, input.to, input.themesDir))
      ),
    },
    themes: {
      list: os.project.themes.list.handler(({ input }) =>
        projectService.themes.list(rootFor(input))
      ),

      read: os.project.themes.read.handler(({ input }) =>
        projectService.themes.read(rootFor(input), input.name)
      ),

      write: os.project.themes.write.handler(({ input }) =>
        errored(async () => {
          const written = await projectService.themes.write(
            rootFor(input),
            input.name,
            input.text,
          );
          // Disk moved under the overlay: refresh the noted document so the
          // dirty comparison clears.
          if (written.error === null) noteDiskDocument(input.name, input.text);
          return written;
        })
      ),

      remove: os.project.themes.remove.handler(({ input }) =>
        errored(async () => {
          const removed = await projectService.themes.remove(rootFor(input), input.name);
          if (removed.error === null) forgetDiskDocument(input.name);
          return removed;
        })
      ),

      copy: os.project.themes.copy.handler(({ input }) =>
        errored(() => projectService.themes.copy(rootFor(input), input.from, input.to))
      ),

      createFacet: os.project.themes.createFacet.handler(({ input }) =>
        errored(() =>
          projectService.themes.createFacet(
            rootFor(input),
            input.name,
            input.base,
            input.kind,
            input.tokens,
          )
        )
      ),

      facets: os.project.themes.facets.handler(({ input }) =>
        projectService.themes.facets(rootFor(input))
      ),
    },

    skills: {
      status: os.project.skills.status.handler(({ input }) =>
        projectSkillStatus(rootFor(input), input.customDir)
      ),

      install: os.project.skills.install.handler(({ input }) =>
        errored(
          () =>
            installProjectSkills(
              defined({
                root: rootFor(input),
                skillDir: input.skillDir,
                general: input.general,
                brandSkill: input.brandSkill,
                brandDir: input.brandDir,
              }),
            ),
          (error) => ({ written: [], error }),
        )
      ),
    },
  },
});
