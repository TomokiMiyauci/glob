export function hasItem<T>(list: T[]): list is [T, ...T[]] {
  return !!list.length;
}

export interface ExtractResult {
  base: URL;
  segments: string[];
}

export function extract(
  url: URL,
  isGlob: (segment: string) => boolean,
): ExtractResult {
  const segments = url.href.replace(url.protocol, "").split("/");
  const [dynamicSegments, fixedSegments] = span(segments, isGlob);
  const seg = fixedSegments.join("/") +
    (dynamicSegments.length ? "/" : "");

  const base = new URL(seg, url);

  return {
    base,
    segments: dynamicSegments,
  };
}

export function span<T>(
  array: T[],
  predicate: (el: T) => boolean,
): [T[], T[]] {
  const i = array.findIndex(predicate);
  const index = i === -1 ? array.length : i;
  return [array.slice(index), array.slice(0, index)];
}
