export type StructureScalar = null;

export interface StructureMap {
  [k: string]: Structure;
}

export type Structure =
  | StructureMap
  | StructureScalar;

export function isStructureScalar(
  structure: Structure,
): structure is StructureScalar {
  return structure === null;
}
