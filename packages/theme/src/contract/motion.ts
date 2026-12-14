/**
 * Motion invariants: an endless loop below `STROBE_FLOOR_MS` reads as a
 * strobe. The floor applies to the loop step only, never to transitions —
 * a theme's slowest transition may be arbitrarily slow because it ends.
 */

const DURATION_PREFIX = "motion.duration";

/** Floor (ms) below which an endless animation reads as a strobe. */
export const STROBE_FLOOR_MS = 250;

/**
 * The loop step's name under `motion.duration`. It is a duration but not a
 * transition duration, so `duration-loop` is not a utility.
 */
export const LOOP_STEP = "loop";

/** Token path every endless animation spends. */
export const LOOP_DURATION = `${DURATION_PREFIX}.${LOOP_STEP}`;

/** Loop fallback when a theme declares no loop step: the slowest transition. */
export const LOOP_FALLBACK = `${DURATION_PREFIX}.slow`;
