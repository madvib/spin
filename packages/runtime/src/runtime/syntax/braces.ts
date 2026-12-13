function skipComment(source: string, start: number, end: number): number {
  if (source[start + 1] === "*") {
    const close = source.indexOf("*/", start + 2);
    return close === -1 ? end : Math.min(close + 2, end);
  }
  if (source[start + 1] !== "/") return start;
  let cursor = start + 2;
  while (cursor < end && source[cursor] !== "\n" && source[cursor] !== "\r") cursor++;
  return cursor;
}

export function skipLiteralOrComment(source: string, j: number, end: number): number {
  const c = source[j]!;
  if (c === '"' || c === "'" || c === "`") return skipQuoted(source, j, end);
  if (c === "/") return skipComment(source, j, end);
  return j;
}

export function matchBrace(source: string, start: number, end: number): number {
  if (start >= end || source[start] !== "{") return end;
  let depth = 0;
  let j = start;
  while (j < end) {
    const next = skipLiteralOrComment(source, j, end);
    if (next !== j) { j = next; continue; }
    const c = source[j]!;
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return j;
    }
    j++;
  }
  return end;
}

export function skipQuoted(source: string, i: number, end: number): number {
  const q = source[i]!;
  if (q !== '"' && q !== "'" && q !== "`") return Math.min(i + 1, end);
  let j = i + 1;
  if (q === "`") {
    let depth = 0;
    while (j < end) {
      const ch = source[j]!;
      if (ch === "\\") {
        j += 2;
        continue;
      }
      if (depth === 0 && ch === "`") return j + 1;
      if (ch === "$" && source[j + 1] === "{") {
        depth++;
        j += 2;
        continue;
      }
      if (depth > 0) {
        const next = skipLiteralOrComment(source, j, end);
        if (next !== j) { j = next; continue; }
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
      }
      j++;
    }
    return end;
  }
  while (j < end) {
    if (source[j] === "\\") {
      j += 2;
      continue;
    }
    if (source[j] === q) return j + 1;
    j++;
  }
  return end;
}
