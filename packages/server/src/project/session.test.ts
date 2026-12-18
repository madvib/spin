import { describe, expect, test } from "bun:test";
import {
  clearOverlay,
  evictCleanOverlay,
  forgetDiskDocument,
  noteDiskDocument,
  noteDiskDocuments,
  onOverlayChange,
  overlayDirty,
  overlayThemes,
  setOverlay,
} from "./session.ts";

const doc = (primary: string): Record<string, unknown> =>
  ({ color: { primary: { $value: primary } } }) as unknown as Parameters<typeof setOverlay>[0][string];

describe("overlay dirty", () => {
  test("a generate noting static themes keeps a save's note", () => {
    clearOverlay();
    noteDiskDocuments({});
    setOverlay({ minimal: doc("#b91c1c") });
    // The save notes the rewritten file; a generate landing after it notes
    // only the static themes its own plugin knows.
    noteDiskDocument("minimal", JSON.stringify(doc("#b91c1c")));
    noteDiskDocuments({ studio: doc("#000000") });
    expect(overlayDirty()).toEqual([]);
    clearOverlay();
  });

  test("a removed theme stops comparing against its own ghost", () => {
    clearOverlay();
    setOverlay({ minimal: doc("#b91c1c") });
    noteDiskDocument("minimal", JSON.stringify(doc("#b91c1c")));
    expect(overlayDirty()).toEqual([]);
    forgetDiskDocument("minimal");
    expect(overlayDirty()).toEqual(["minimal"]);
    clearOverlay();
  });

  test("key order alone does not read dirty", () => {
    clearOverlay();
    noteDiskDocument("minimal", JSON.stringify({ b: 1, a: { d: 4, c: 3 } }));
    setOverlay({ minimal: { a: { c: 3, d: 4 }, b: 1 } as unknown as Parameters<typeof setOverlay>[0][string] });
    expect(overlayDirty()).toEqual([]);
    clearOverlay();
  });

  test("noted disk documents are copies the caller cannot mutate", () => {
    clearOverlay();
    setOverlay({ minimal: doc("#b91c1c") });
    const diskDoc: { color: { primary: { $value: string } } } = {
      color: { primary: { $value: "#b91c1c" } },
    };
    noteDiskDocuments({
      minimal: diskDoc as unknown as Parameters<typeof setOverlay>[0][string],
    });
    diskDoc.color.primary.$value = "#111111";
    expect(overlayDirty()).toEqual([]);
    clearOverlay();
  });

  test("a throwing listener does not starve the others", () => {
    clearOverlay();
    const seen: string[] = [];
    const offBad = onOverlayChange(() => {
      throw new Error("boom");
    });
    const offGood = onOverlayChange(() => seen.push("good"));
    expect(() => setOverlay({ minimal: doc("#b91c1c") })).toThrow("boom");
    expect(seen).toEqual(["good"]);
    offBad();
    offGood();
    clearOverlay();
  });

  test("an edit still reads dirty against the noted disk", () => {
    clearOverlay();
    noteDiskDocument("minimal", JSON.stringify(doc("#111111")));
    setOverlay({ minimal: doc("#b91c1c") });
    expect(overlayDirty()).toEqual(["minimal"]);
    clearOverlay();
  });
});

describe("evictCleanOverlay", () => {
  test("a clean entry is evicted so the next disk read shows through", () => {
    clearOverlay();
    noteDiskDocuments({ minimal: doc("#b91c1c") });
    setOverlay({ minimal: doc("#b91c1c") });
    expect(evictCleanOverlay("minimal")).toBe(true);
    expect(overlayThemes()).toEqual({});
    clearOverlay();
  });

  test("a dirty entry (unsaved studio work) is kept", () => {
    clearOverlay();
    noteDiskDocuments({ minimal: doc("#b91c1c") });
    setOverlay({ minimal: doc("#111111") });
    expect(evictCleanOverlay("minimal")).toBe(false);
    expect(overlayThemes()).toEqual({ minimal: doc("#111111") });
    clearOverlay();
  });

  test("unknown and unnoted names are no-ops", () => {
    clearOverlay();
    forgetDiskDocument("minimal");
    expect(evictCleanOverlay("minimal")).toBe(false);
    setOverlay({ minimal: doc("#b91c1c") });
    expect(evictCleanOverlay("minimal")).toBe(false);
    clearOverlay();
  });
});
