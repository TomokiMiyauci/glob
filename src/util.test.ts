import { extract, type ExtractResult } from "./util.ts";
import { describe, it } from "@std/testing/bdd";
import { expect } from "@std/expect";
import testSuite from "./util.test.json" with { type: "json" };
import { isGlob } from "@std/path/is-glob";

describe("extract", () => {
  for (const testCase of testSuite.cases) {
    it("", () => {
      const input = new URL(testCase.input);
      const result = extract(input, isGlob);
      const expected = {
        base: new URL(testCase.output.base),
        segments: testCase.output.segments,
      } satisfies ExtractResult;

      expect(result).toEqual(expected);
    });
  }
});
