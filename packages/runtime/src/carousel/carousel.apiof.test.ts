import { test } from "bun:test";
import { deepStrictEqual } from "node:assert/strict";
import type { CarouselApi } from "./carousel.presentation.ts";

// The derived api's public surface, pinned: removing a reader, method,
// command, part, or slot from the def removes it here, and this test
// names what the component promises. The def is the single source —
// this list is the contract readers check against, not a second copy.
test("CarouselApi promises the component's surface", () => {
  const keys: (keyof CarouselApi)[] = [
    "state",
    "slides",
    "index",
    "pageCount",
    "slidesInView",
    "isPlaying",
    "isDragging",
    "isSettling",
    "dragStatus",
    "canScrollNext",
    "canScrollPrev",
    "getProgress",
    "getProgressText",
    "getProgressRows",
    "isInView",
    "refresh",
    "scrollToIndex",
    "scrollTo",
    "scrollNext",
    "scrollPrev",
    "play",
    "pause",
    "next",
    "prev",
    "goTo",
    "setAutoplay",
    "Root",
    "Control",
    "ItemGroup",
    "Item",
    "PrevTrigger",
    "NextTrigger",
    "AutoplayTrigger",
    "IndicatorGroup",
    "Indicator",
    "ProgressText",
    "AutoplayProgress",
    "AutoplayProgressFill",
    "getItemIndexes",
    "getIndicatorIndexes",
  ];
  deepStrictEqual(keys.length, 40);
  // Derived member signatures: state union, typed command tuples, typed
  // methods, and typed slot parameter records.
  type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
    : false;
  const stateTyped: AssertExact<CarouselApi["state"], "idle" | "autoplay"> =
    true;
  const goToTyped: AssertExact<CarouselApi["goTo"], (index: number) => void> =
    true;
  const isInViewTyped: AssertExact<
    CarouselApi["isInView"],
    (index: number) => boolean
  > = true;
  // Variant keys flow from the def into the noun-first style bags: the
  // part and slot calls accept exactly the visual states the examples use.
  type PartStyle<F extends (...args: never[]) => unknown> = NonNullable<Parameters<F>[0]>;
  type SlotStyle<F extends (...args: never[]) => unknown> = NonNullable<Parameters<F>[1]>;
  const itemGroupVariants: AssertExact<
    keyof PartStyle<CarouselApi["ItemGroup"]>,
    "base" | "horizontal" | "vertical" | "dragging"
  > = true;
  const itemVariants: AssertExact<
    keyof SlotStyle<CarouselApi["Item"]>,
    "base" | "inView"
  > = true;
  const indicatorVariants: AssertExact<
    keyof SlotStyle<CarouselApi["Indicator"]>,
    "base" | "current" | "focused"
  > = true;
  const prevVariants: AssertExact<
    keyof PartStyle<CarouselApi["PrevTrigger"]>,
    "base" | "focused"
  > = true;
  const autoplayTriggerVariants: AssertExact<
    keyof PartStyle<CarouselApi["AutoplayTrigger"]>,
    "base" | "playing" | "focused"
  > = true;
  const progressVariants: AssertExact<
    keyof PartStyle<CarouselApi["AutoplayProgress"]>,
    "base" | "playing"
  > = true;
  const progressFillVariants: AssertExact<
    keyof PartStyle<CarouselApi["AutoplayProgressFill"]>,
    "base" | "playing"
  > = true;
  deepStrictEqual(
    [
      stateTyped,
      goToTyped,
      isInViewTyped,
      itemGroupVariants,
      itemVariants,
      indicatorVariants,
      prevVariants,
      autoplayTriggerVariants,
      progressVariants,
      progressFillVariants,
    ].every(Boolean),
    true,
  );
});
