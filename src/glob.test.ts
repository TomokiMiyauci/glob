import { expect } from "@std/expect";
import { Glob } from "./glob.ts";
import testData from "./cases.json" with { type: "json" };
import { MemoryFileSystem } from "../tests/file_system.ts";
import { createNode } from "../tests/node.ts";

for (const testCase of testData.cases) {
  Deno.test(testCase.name, async () => {
    const tree = createNode(testData.structure);

    const fs = new MemoryFileSystem(tree);
    const glob = new Glob(fs);
    const url = new URL(testCase.pattern);
    const iter = glob.walk(url);
    const entries = await Array.fromAsync(iter);
    const expected = testCase.expected.map((entry) => ({
      type: entry.type,
      url: new URL(entry.url),
    }));

    expect(entries).toEqual(expected);
  });
}
