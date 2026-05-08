import type { Entry, EntryType, FileSystem } from "../../type.ts";

export class DenoFileSystem implements FileSystem {
  /**
   * @throws Error if permission is defined.
   */
  async *readDir(url: URL): AsyncIterable<Entry> {
    try {
      const iter = Deno.readDir(url);

      for await (const dirEntry of iter) {
        if (dirEntry.isSymlink) {
          continue;
        }

        const name = dirEntry.name;
        const type = dirEntry.isDirectory ? "directory" : "file";
        const segment = type === "directory" ? name + "/" : name;
        const source = new URL(segment, url);

        const entry = { name, type, url: source } satisfies Entry;

        yield entry;
      }
    } catch (e) {
      if (e instanceof Deno.errors.NotFound) {
        return null;
      }

      throw e;
    }
  }

  /**
   * @throws Error if permission is defined.
   */
  async stat(url: URL): Promise<EntryType | null> {
    try {
      const info = await Deno.stat(url);

      if (info.isFile) return "file";
      if (info.isDirectory) return "directory";

      return null;
    } catch (e) {
      if (e instanceof Deno.errors.NotFound) {
        return null;
      }

      throw e;
    }
  }
}
