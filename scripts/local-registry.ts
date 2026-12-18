/**
 * Serve packed @spinjs tarballs for the docs playground, locally.
 *
 * The playground sandbox resolves `@spinjs/spin` and `@spinjs/dev` from
 * `${VITE_SPIN_SCOPED_REGISTRY}/npm:<pkg>@<ver>/<file>` URLs (the shape
 * public CDNs use). This script packs the publishable packages
 * (`scripts/pack.ts`), unpacks them into that layout under
 * `.cache/spin-local-registry/`, and serves it statically — no registry
 * install needed. Requires a prior `bun run build:dist`.
 *
 * Usage: `bun run scripts/local-registry.ts [port]` (default 4873).
 * Then: `VITE_SPIN_SCOPED_REGISTRY=http://localhost:4873 bun run dev:docs`
 */

import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const STAGE = join(ROOT, ".cache/spin-local-registry");
const PACKAGES = [
  { dir: "runtime", name: "@spinjs/spin", file: "spinjs-spin" },
  { dir: "dev", name: "@spinjs/dev", file: "spinjs-dev" },
] as const;
const CONTENT_TYPES: Record<string, string> = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".map": "application/json",
};

async function versionOf(dir: string): Promise<string> {
  const manifest = JSON.parse(
    await readFile(join(ROOT, "packages", dir, "package.json"), "utf8"),
  ) as { version: string };
  return manifest.version;
}

async function run(cmd: string[]): Promise<void> {
  const proc = Bun.spawn(cmd, { stdout: "inherit", stderr: "inherit" });
  if ((await proc.exited) !== 0) throw new Error(`${cmd.join(" ")} failed`);
}

async function main(): Promise<void> {
  for (const { dir } of PACKAGES) {
    if (!existsSync(join(ROOT, "packages", dir, "dist"))) {
      throw new Error(`packages/${dir}/dist is missing — run \`bun run build:dist\` first`);
    }
  }
  await rm(STAGE, { recursive: true, force: true });
  const tarballDir = join(STAGE, "tarballs");
  await mkdir(tarballDir, { recursive: true });
  await run(["bun", "run", join(ROOT, "scripts/pack.ts"), tarballDir]);

  const layout = join(STAGE, "registry");
  for (const pkg of PACKAGES) {
    const version = await versionOf(pkg.dir);
    const tarball = join(tarballDir, `${pkg.file}-${version}.tgz`);
    if (!existsSync(tarball)) throw new Error(`packed tarball missing: ${tarball}`);
    const unpacked = join(STAGE, `unpacked-${pkg.file}`);
    await mkdir(unpacked, { recursive: true });
    await run(["tar", "-xzf", tarball, "-C", unpacked]);
    const dest = join(layout, `npm:${pkg.name}@${version}`);
    await mkdir(dest, { recursive: true });
    await cp(join(unpacked, "package"), dest, { recursive: true });
  }

  const port = Number(process.argv[2] ?? 4873);
  Bun.serve({
    port,
    fetch(req) {
      const { pathname } = new URL(req.url);
      const file = resolve(layout, `.${decodeURIComponent(pathname)}`);
      if (!file.startsWith(layout) || !existsSync(file)) {
        return new Response("not found", { status: 404 });
      }
      const ext = pathname.slice(pathname.lastIndexOf("."));
      return new Response(Bun.file(file), {
        headers: { "content-type": CONTENT_TYPES[ext] ?? "application/octet-stream" },
      });
    },
  });
  console.log(
    `spin local registry on http://localhost:${port} — start docs with ` +
      `VITE_SPIN_SCOPED_REGISTRY=http://localhost:${port} bun run dev:docs`,
  );
}

if (import.meta.main) await main();
