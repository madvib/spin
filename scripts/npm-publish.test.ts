import assert from "node:assert/strict";
import { test } from "bun:test";
import {
  compareVersions,
  ensurePublishedPackage,
  type NpmRegistry,
  type PublishTarget,
} from "./npm-publish.ts";

function target(overrides: Partial<PublishTarget> = {}): PublishTarget {
  return {
    pkg: "@spinjs/components",
    version: "0.3.0",
    tag: "latest",
    tarball: "./dist-tarballs/spinjs-components-0.3.0.tgz",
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
    { tarball: "./dist-tarballs/spinjs-components-0.3.0.tgz", tag: "latest" },
  ]);
  assert.match(outcome, /published @spinjs\/components@0\.3\.0/);
});

test("a retry skips the version that is already published with the same content", async () => {
  const f = fake({
    versions: { "@spinjs/components@0.3.0": "aaa" },
    tags: { "@spinjs/components:latest": "0.3.0" },
  });
  const outcome = await ensurePublishedPackage(f.registry, target());
  assert.equal(f.published.length, 0);
  assert.equal(f.added.length, 0);
  assert.match(outcome, /already published/);
});

test("the same version with different content is refused, never overwritten", async () => {
  const f = fake({ versions: { "@spinjs/components@0.3.0": "bbb" } });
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
  const f = fake({ tags: { "@spinjs/components:latest": "0.3.0" } });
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
    versions: { "@spinjs/components@0.2.0": "aaa" },
    tags: { "@spinjs/components:latest": "0.3.0" },
  });
  await assert.rejects(
    () => ensurePublishedPackage(f.registry, target({ version: "0.2.0" })),
    /Leaving latest where it is/,
  );
  assert.equal(f.added.length, 0);
});
