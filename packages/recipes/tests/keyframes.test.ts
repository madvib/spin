import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import { KEYFRAME_NAMES } from "../src/keyframes.ts";

test("keyframe names list the closed shipped set", () => {
  deepStrictEqual([...KEYFRAME_NAMES].sort(), [
    "backdrop-in",
    "dialog-in",
    "fade-in",
    "ping",
    "progress-busy",
    "progress-indeterminate",
    "pulse",
    "slide-up",
    "spin",
    "spin-skeleton-pulse",
  ]);
});
