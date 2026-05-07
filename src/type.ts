export interface Matcher {
  isGlob(segment: string): boolean;
  match(name: string, segment: string): boolean;
  parse(segment: string): "deep" | "flat";
}
