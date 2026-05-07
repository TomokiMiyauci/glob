export function hasItem<T>(list: T[]): list is [T, ...T[]] {
  return !!list.length;
}
