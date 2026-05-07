import type { Matcher } from "./type.ts";
import { globToRegExp, isGlob } from "@std/path";

export interface MatcherOptions {
  globstar?: boolean;
  caseInsensitive?: boolean;
}

export class BasicMatcher implements Matcher {
  constructor(private options?: MatcherOptions) {}
  isGlob(value: string): boolean {
    return isGlob(value);
  }
  match(name: string, segment: string): boolean {
    const re = globToRegExp(segment, {
      globstar: this.options?.globstar,
      caseInsensitive: this.options?.caseInsensitive,
    });

    return re.test(name);
  }
  parse(segment: string): "deep" | "flat" {
    return segment === "**" ? "deep" : "flat";
  }
}
