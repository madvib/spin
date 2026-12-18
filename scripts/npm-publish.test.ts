import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "bun:test";
import {
  compareVersions,
  distTagForReleaseTag,
  ensurePublishedPackage,
  type NpmRegistry,
  type PublishTarget,
} from "./npm-publish.ts";

function target(overrides: Partial<PublishTarget> = {}): PublishTarget {
  return {
    pkg: "@spinjs/spin",
    version: "0.3.0",
    tag: "latest",
    tarball: "./dist-tarballs/spinjs-spin-0.3.0.tgz",
    shasum: "aaa",
    ...overrides,
  };
}

function fake(state: { versions?: Record<string, string>; tags?: Record<string, string> } = {}): {
  registry: NpmRegistry;
  published: { tarball: string; tag: string }[];
  added: { pkg: string; version: string; tag: string }[];
} {
  const versions = new Map(Object.entries(state.versions ?? {}));
  const tags = new Map(Object.entries(state.tags ?? {}));
  const published: { tarball: string; tag: string }[] = [];
  const added: { pkg: string; version: string; tag: string }[] = [];
  const registry: NpmRegistry = {
    async versionShasum(pkg, version) {
      return versions.get(`${pkg}@${version}`) ?? null;
    },
    async tagVersion(pkg, tag) {
      return tags.get(`${pkg}:${tag}`) ?? null;
    },
    async publish(tarball, tag) {
      published.push({ tarball, tag });
    },
    async addTag(pkg, version, tag) {
      added.push({ pkg, version, tag });
    },
  };
  return { registry, published, added };
}

test("stable versions compare above their prereleases", () => {
  assert.equal(compareVersions("0.3.0", "0.3.0"), 0);
  assert.ok(compareVersions("0.3.0", "0.2.9") > 0);
  assert.ok(compareVersions("0.3.0", "0.3.0-rc.1") > 0);
  assert.ok(compareVersions("0.3.0-rc.1", "0.3.0-alpha.1") > 0);
  assert.ok(compareVersions("0.3.0-alpha.1", "0.3.0-alpha.2") < 0);
  assert.ok(compareVersions("0.2.0", "0.10.0") < 0);
});

test("a missing version publishes under its tag", async () => {
  const f = fake();
  const outcome = await ensurePublishedPackage(f.registry, target());
  assert.deepEqual(f.published, [
    { tarball: "./dist-tarballs/spinjs-spin-0.3.0.tgz", tag: "latest" },
  ]);
  assert.match(outcome, /published @spinjs\/spin@0\.3\.0/);
});

test("a retry skips the version that is already published with the same content", async () => {
  const f = fake({
    versions: { "@spinjs/spin@0.3.0": "aaa" },
    tags: { "@spinjs/spin:latest": "0.3.0" },
  });
  const outcome = await ensurePublishedPackage(f.registry, target());
  assert.equal(f.published.length, 0);
  assert.equal(f.added.length, 0);
  assert.match(outcome, /already published/);
});

test("the same version with different content is refused, never overwritten", async () => {
  const f = fake({ versions: { "@spinjs/spin@0.3.0": "bbb" } });
  const error = await ensurePublishedPackage(f.registry, target()).then(
    () => null,
    (error: unknown) => error,
  );
  assert.ok(error instanceof Error);
  assert.match(error.message, /different content/);
  assert.match(error.message, /rebuild/);
  assert.equal(f.published.length, 0);
  assert.equal(f.added.length, 0);
});

test("a backport never moves a newer latest backwards", async () => {
  const f = fake({ tags: { "@spinjs/spin:latest": "0.3.0" } });
  await assert.rejects(
    () => ensurePublishedPackage(f.registry, target({ version: "0.2.1" })),
    /move latest backwards/,
  );
  assert.equal(f.published.length, 0);
});

test("a missing non-latest tag is repaired without republishing", async () => {
  const f = fake({ versions: { "@spinjs/dev@0.3.0-rc.1": "aaa" } });
  const outcome = await ensurePublishedPackage(
    f.registry,
    target({
      pkg: "@spinjs/dev",
      version: "0.3.0-rc.1",
      tag: "rc",
      tarball: "./dist-tarballs/spinjs-dev-0.3.0-rc.1.tgz",
    }),
  );
  assert.equal(f.published.length, 0);
  assert.deepEqual(f.added, [{ pkg: "@spinjs/dev", version: "0.3.0-rc.1", tag: "rc" }]);
  assert.match(outcome, /repaired tag 'rc'/);
});

test("an old re-run leaves a newer latest where it is", async () => {
  const f = fake({
    versions: { "@spinjs/spin@0.2.0": "aaa" },
    tags: { "@spinjs/spin:latest": "0.3.0" },
  });
  await assert.rejects(
    () => ensurePublishedPackage(f.registry, target({ version: "0.2.0" })),
    /Leaving latest where it is/,
  );
  assert.equal(f.added.length, 0);
});

test("registry warnings do not corrupt npm's JSON output", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-npm-publish-"));
  try {
    const tarball = join(root, "package.tgz");
    const content = "release fixture";
    const shasum = createHash("sha1").update(content).digest("hex");
    await writeFile(tarball, content);
    await writeFile(join(root, "npm"), `#!/bin/sh
if [ "$1" = "view" ] && [ "$3" = "dist.shasum" ]; then
  printf '"${shasum}"\\n'
elif [ "$1" = "view" ] && [ "$3" = "dist-tags" ]; then
  printf '{"latest":"0.3.0"}\\n'
else
  echo "unexpected npm command: $*" >&2
  exit 1
fi
echo "npm warn registry advisory" >&2
`, { mode: 0o755 });
    const child = Bun.spawn(
      [process.execPath, resolve(import.meta.dir, "npm-publish.ts"), "0.3.0", "latest", "@example/pkg", tarball],
      { env: { ...process.env, PATH: `${root}${delimiter}${process.env["PATH"] ?? ""}` }, stdout: "pipe", stderr: "pipe" },
    );
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    assert.equal(code, 0, stderr);
    assert.match(stdout, /already published: @example\/pkg@0\.3\.0 already carries tag 'latest'/);
    assert.match(stderr, /npm warn registry advisory/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("stable releases publish as latest", () => {
  assert.equal(distTagForReleaseTag("v0.3.0"), "latest");
  assert.equal(distTagForReleaseTag("v1.0.0"), "latest");
});

test("known prereleases publish under their own tag", () => {
  assert.equal(distTagForReleaseTag("v0.3.0-alpha.1"), "alpha");
  assert.equal(distTagForReleaseTag("v0.3.0-beta.2"), "beta");
  assert.equal(distTagForReleaseTag("v0.3.0-preview.1"), "preview");
  assert.equal(distTagForReleaseTag("v0.3.0-rc.1"), "rc");
});

test("unknown prereleases never fall through to latest", () => {
  for (const tag of [
    "v0.3.0-qc4",
    "v0.3.0-nightly.1",
    "v0.3.0-canary.0",
    "v0.3.0-next",
    "v0.3.0-rc1",
  ]) {
    assert.throws(() => distTagForReleaseTag(tag), /unknown prerelease/);
  }
});

test("malformed tags are refused", () => {
  for (const tag of ["0.3.0", "v0.3", "latest", ""]) {
    assert.throws(() => distTagForReleaseTag(tag), /not an exact semver tag/);
  }
});
