/** Hover ranges over a file's text, in the text's own offsets. */
export interface HoverRange {
  readonly start: number;
  readonly end: number;
  /** `signature` or `signature\n\ndocsMarkdown`, as the code tip renders. */
  readonly text: string;
}

/** Computes hover ranges for one project's files. Implementations never throw. */
export interface HoverProvider {
  rangesFor(file: string, text: string): Promise<readonly HoverRange[]>;
  dispose(): void;
}

/** No hover available (no TS7 native server resolvable for the project). */
export class NullHoverProvider implements HoverProvider {
  rangesFor(): Promise<readonly HoverRange[]> {
    return Promise.resolve([]);
  }

  dispose(): void {}
}
