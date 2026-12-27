/** Framework-agnostic reactive cell interface structurally compatible with Vue Ref/ShallowRef. */
export interface MutableBox<T> {
  value: T;
}

/** Create a lightweight mutable box for framework-agnostic runtime state. */
export function createBox<T>(initial: T): MutableBox<T> {
  return { value: initial };
}
