import { BasicMatcher } from "./matcher.ts";
import type { Matcher } from "./type.ts";
import { hasItem } from "./util.ts";

export type EntryType = "file" | "directory";

export interface Entry {
  /** The file name of the entry. It is just the entity name and does not
   * include the full path. */
  name: string;

  type: EntryType;
}

export interface WalkEntry {
  type: EntryType;
  url: URL;
}

export interface FileSystem {
  stat(url: URL): Promise<EntryType>;
  readDir(url: URL): AsyncIterable<Entry>;
}

export type Order = "depth" | "width";

export interface GlobOptions {
  order?: Order;
  matcher?: Matcher;
}

export class Glob {
  #matcher: Matcher;
  constructor(private fs: FileSystem, options: GlobOptions = {}) {
    this.#matcher = options.matcher ?? new BasicMatcher();
  }

  async *walk(source: URL): AsyncIterable<WalkEntry> {
    const segments = parseSegments(source);

    const firstGlobIndex = segments.findIndex((segment) =>
      this.#matcher.isGlob(segment)
    );
    const fixedCount = firstGlobIndex === -1 ? segments.length : firstGlobIndex;

    const fixedSegments = segments.slice(0, fixedCount);
    const dynamicSegments = segments.slice(fixedCount);

    const currentRoot = fixedSegments.reduce((base, seg, i) => {
      const isLast = i === fixedSegments.length - 1;
      const suffix = (!isLast || dynamicSegments.length > 0) ? "/" : "";

      return new URL(encodeURIComponent(seg) + suffix, base);
    }, new URL("/", source));

    const type = await this.fs.stat(currentRoot);

    const rootEntry: WalkEntry = {
      type,
      url: currentRoot,
    };

    if (hasItem(dynamicSegments)) {
      if (rootEntry.type !== "directory") return;
      yield* this.processSegments([rootEntry], dynamicSegments);
    } else {
      yield rootEntry;
    }
  }

  private async *processSegments(
    matches: WalkEntry[],
    segments: [string, ...string[]],
  ): AsyncIterable<WalkEntry> {
    const [segment, ...restSegments] = segments;
    const nextMatches = new Map<string, WalkEntry>();

    for (const match of matches) {
      for await (const next of this.walkEntry(match, segment)) {
        nextMatches.set(next.url.href, next);
      }
    }

    const iter = nextMatches.values();

    if (hasItem(restSegments)) {
      yield* this.processSegments(iter.toArray(), restSegments);
    } else {
      yield* iter;
    }
  }

  private async *walkEntry(
    entry: WalkEntry,
    segment: string,
  ): AsyncIterable<WalkEntry> {
    if (entry.type !== "directory") return;

    const mode = this.#matcher.parse(segment);

    switch (mode) {
      case "deep": {
        yield entry;

        for await (const walkEntry of this.walkUrl(entry.url)) {
          yield walkEntry;
        }
        break;
      }
      case "flat": {
        for await (const childEntry of this.fs.readDir(entry.url)) {
          const result = this.#matcher.match(childEntry.name, segment);

          if (result) {
            yield createWalkEntry(entry.url, childEntry);
          }
        }
      }
    }
  }

  private async *walkUrl(url: URL): AsyncIterable<WalkEntry> {
    const iter = this.fs.readDir(url);

    for await (const entry of iter) {
      const walkEntry = createWalkEntry(url, entry);

      yield walkEntry;

      switch (walkEntry.type) {
        case "file": {
          continue;
        }
        case "directory": {
          yield* this.walkUrl(walkEntry.url);
        }
      }
    }
  }
}

export function parseSegments(url: URL): string[] {
  const segments = url.pathname.split("/").filter(Boolean);

  return segments;
}

function createWalkEntry(baseUrl: URL, source: Entry): WalkEntry {
  return {
    type: source.type,
    url: new URL(
      encodeURIComponent(source.name) +
        (source.type === "directory" ? "/" : ""),
      baseUrl,
    ),
  };
}
