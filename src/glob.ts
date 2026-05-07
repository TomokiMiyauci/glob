import { BasicMatcher } from "./matcher.ts";
import type { Matcher } from "./type.ts";
import { extract, hasItem } from "./util.ts";
import { join } from "@std/path";

export type EntryType = "file" | "directory";

export interface Entry {
  /** The file name of the entry. It is just the entity name and does not
   * include the full path. */
  name: string;

  type: EntryType;
}

/**
 * Walk entry for {@link Glob.walk}.
 */
export interface WalkEntry {
  type: EntryType;

  /**
   * Source URL.
   */
  url: URL;
}

export interface FileSystem {
  /**
   * Resolves to a {@linkcode EntryType} for the specified {@linkcode url}.
   */
  stat(url: URL): Promise<EntryType>;

  /**
   * Reads the child given by {@linkcode url} and returns an async iterable of {@linkcode Entry}.
   */
  readDir(url: URL): AsyncIterable<Entry>;
}

export type Order = "depth" | "width";

/**
 * Options for {@linkcode Glob}.
 */
export interface GlobOptions {
  order?: Order;

  /**
   * Custom glob matcher.
   *
   * @default {@linkcode BasicMatcher}
   */
  matcher?: Matcher;
}

/**
 * @example Basic usage
 *
 * ```ts
 * declare const fs: FileSystem;
 * const glob = new Glob(fs);
 * const source = new URL("file:///path/to/**\/*.txt");
 * const iter = glob.walk(source);
 *
 * for await(const entry of iter) {
 * }
 * ```
 */
export class Glob {
  #matcher: Matcher;

  constructor(
    private fs: Readonly<FileSystem>,
    options: Readonly<GlobOptions> = {},
  ) {
    this.#matcher = options.matcher ?? new BasicMatcher();
  }

  async *walk(source: URL): AsyncIterable<WalkEntry> {
    const isGlob = this.#matcher.isGlob.bind(this.#matcher);
    const parsed = extract(source, isGlob);

    const type = await this.fs.stat(parsed.base);

    const rootEntry = { type, url: parsed.base } satisfies WalkEntry;

    if (hasItem(parsed.segments)) {
      if (rootEntry.type !== "directory") return;
      yield* this.processSegments([rootEntry], parsed.segments);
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

function createWalkEntry(baseUrl: URL, source: Entry): WalkEntry {
  const pathname = join(baseUrl.pathname, encodeURIComponent(source.name));

  return {
    type: source.type,
    url: new URL(pathname, baseUrl),
  };
}
