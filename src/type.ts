export interface Matcher {
  isGlob(segment: string): boolean;
  match(name: string, segment: string): boolean;
  parse(segment: string): "deep" | "flat";
}

export interface FileSystem {
  /**
   * Resolves to a {@linkcode EntryType} for the specified {@linkcode url}.
   */
  stat(url: URL): Promise<EntryType | null>;

  /**
   * Reads the child given by {@linkcode url} and returns an async iterable of {@linkcode Entry}.
   */
  readDir(url: URL): AsyncIterable<Entry>;
}

export type EntryType = "file" | "directory";

export interface Entry extends WalkEntry {
  /** The file name of the entry. It is just the entity name and does not
   * include the full path. */
  name: string;
}

/**
 * Walk entry.
 */
export interface WalkEntry {
  type: EntryType;

  /**
   * Source URL.
   */
  url: URL;
}
