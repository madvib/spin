// The @keyframes blocks every animation spends, as text: the single source
// the plugin emits usage-proofed blocks from. Names derive below, so the
// set cannot disagree with the definitions.
export const KEYFRAMES_CSS = `@keyframes backdrop-in {
  from {
    opacity: 0;
  }
}

@keyframes dialog-in {
  from {
    opacity: 0;
    transform: translateY(0.5rem) scale(0.98);
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
}

@keyframes ping {
  75%,
  100% {
    opacity: 0;
    transform: scale(2);
  }
}

@keyframes progress-busy {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
}

/* A literal because a sweep has no upper bound to scale against. */
@keyframes progress-indeterminate {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0% 0;
  }
}

@keyframes pulse {
  50% {
    opacity: 0.5;
  }
}

@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(var(--motion-distance, 0.75rem));
  }
}

@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}

/* 0.55 is a loading state, not a token: no scale owns a loading state. */
@keyframes spin-skeleton-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}
`;

export const KEYFRAME_NAMES: ReadonlySet<string> = new Set(
  [...KEYFRAMES_CSS.matchAll(/^@keyframes ([\w-]+)/gm)].map((m) => m[1]!),
);

/** The animation names authors may write (`animate-<name>`), plus `none`. */
export const AUTHOR_ANIMATIONS: readonly string[] = [
  "fade-in",
  "none",
  "ping",
  "pulse",
  "slide-up",
  "spin",
];
