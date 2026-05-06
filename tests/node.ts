import { isStructureScalar, type Structure } from "./structure.ts";

interface BaseNode {
  type: string;
  name: string;
}

export interface DirectoryNode extends BaseNode {
  type: "directory";
  children: Node[];
}

export interface FileNode extends BaseNode {
  type: "file";
}

export type Node = DirectoryNode | FileNode;

export function createNode(structure: Structure, name: string = ""): Node {
  if (isStructureScalar(structure)) {
    return {
      type: "file",
      name,
    };
  }

  const entries = Object.entries(structure);
  const children = entries.map(([name, structure]) => {
    return createNode(structure, name);
  });

  return {
    type: "directory",
    name,
    children,
  };
}

export function lookupNode(
  node: Node,
  paths: [string, ...string[]],
): Node | null {
  const [current, ...rest] = paths;

  if (node.name !== current) return null;

  const [next, ...nextRest] = rest;

  if (typeof next !== "string") {
    return node;
  }

  switch (node.type) {
    case "directory": {
      const nextChild = node.children.find((child) => child.name === next);

      if (nextChild) {
        return lookupNode(nextChild, [next, ...nextRest]);
      }

      return null;
    }
    case "file": {
      return null;
    }
  }
}
