import type { Entry, EntryType, FileSystem } from "../src/type.ts";
import { lookupNode, type Node } from "./node.ts";

export class MemoryFileSystem implements FileSystem {
  constructor(private root: Node) {}

  stat(url: URL): Promise<EntryType> {
    const node = this.resolve(url);

    if (!node) {
      throw new Error(`Not found: ${url.pathname}`);
    }

    return Promise.resolve(node.type);
  }

  async *readDir(url: URL): AsyncIterable<Entry> {
    const node = this.resolve(url);

    if (!node) {
      throw new Error(`Not found: ${url.pathname}`);
    }

    if (node.type !== "directory") {
      throw new Error(`Not a directory: ${url.pathname}`);
    }

    for (const child of node.children) {
      const childPath = child.type === "directory"
        ? child.name + "/"
        : child.name;
      const pathname = url.pathname + childPath;

      yield {
        name: child.name,
        type: child.type,
        url: new URL(pathname, url),
      };
    }
  }

  private resolve(url: URL): Node | null {
    const segments = url.pathname.split("/").filter(Boolean).map(
      decodeURIComponent,
    );

    const node = lookupNode(this.root, ["", ...segments]);

    return node;
  }
}
