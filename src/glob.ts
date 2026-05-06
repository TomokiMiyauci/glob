import { globToRegExp, isGlob } from "@std/path";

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

interface InternalEntry extends WalkEntry {
  name: string;
}

export interface FileSystem {
  stat(url: URL): Promise<EntryType>;
  readDir(url: URL): AsyncIterable<Entry>;
}

export interface GlobOptions {
  globstar?: boolean;
  caseInsensitive?: boolean;
}

export class Glob {
  constructor(private fs: FileSystem, private options: GlobOptions = {}) {}

  async *walk(source: URL): AsyncIterable<WalkEntry> {
    const segments = source.pathname.split("/").filter(Boolean);

    const firstGlobIndex = segments.findIndex(isGlob);
    const fixedCount = firstGlobIndex === -1 ? segments.length : firstGlobIndex;

    const fixedSegments = segments.slice(0, fixedCount);
    const dynamicSegments = segments.slice(fixedCount);

    const currentRoot = fixedSegments.reduce((base, seg, i) => {
      const isLast = i === fixedSegments.length - 1;
      const suffix = (!isLast || dynamicSegments.length > 0) ? "/" : "";

      return new URL(encodeURIComponent(seg) + suffix, base);
    }, new URL("/", source));

    const type = await this.fs.stat(currentRoot);

    const rootEntry: InternalEntry = {
      type,
      url: currentRoot,
      name: fixedSegments[fixedSegments.length - 1] ?? "",
    };

    if (dynamicSegments.length > 0) {
      if (rootEntry.type !== "directory") return;
      yield* this.processSegments([rootEntry], dynamicSegments);
    } else {
      yield { type: rootEntry.type, url: rootEntry.url };
    }
  }

  private async *processSegments(
    matches: InternalEntry[],
    segments: string[],
  ): AsyncIterable<WalkEntry> {
    if (segments.length === 0) {
      for (const match of matches) {
        yield {
          type: match.type,
          url: match.url,
        };
      }
      return;
    }

    const [currentSegment, ...remainingSegments] = segments as [
      string,
      ...string[],
    ];
    const nextMatches = new Map<string, InternalEntry>();

    for (const match of matches) {
      for await (const next of this.advanceMatch(match, currentSegment)) {
        nextMatches.set(next.url.href, next);
      }
    }

    yield* this.processSegments([...nextMatches.values()], remainingSegments);
  }

  private async *advanceMatch(
    current: InternalEntry,
    segment: string,
  ): AsyncIterable<InternalEntry> {
    if (current.type !== "directory") return;

    if (segment === "**") {
      yield current;

      for await (const sub of this.walkEntry(current.url)) {
        yield sub;
      }
    } else {
      const re = globToRegExp(segment, {
        globstar: this.options.globstar,
        caseInsensitive: this.options.caseInsensitive,
      });

      for await (const sub of this.fs.readDir(current.url)) {
        if (re.test(sub.name)) {
          yield createEntry(current.url, sub);
        }
      }
    }
  }

  private async *walkEntry(url: URL): AsyncIterable<InternalEntry> {
    const iter = this.fs.readDir(url);

    for await (const sub of iter) {
      const entry = createEntry(url, sub);

      yield entry;

      switch (sub.type) {
        case "file": {
          continue;
        }
        case "directory": {
          yield* this.walkEntry(entry.url);
        }
      }
    }
  }
}

function createEntry(baseUrl: URL, source: Entry): InternalEntry {
  return {
    name: source.name,
    type: source.type,
    url: new URL(
      encodeURIComponent(source.name) +
        (source.type === "directory" ? "/" : ""),
      baseUrl,
    ),
  };
}
