import type { FieldDefinition } from './schema.js';

/** Unordered fields have priority zero; equal priorities retain markup order. */
export function fieldOrder(order: unknown): number {
  return typeof order === 'number' && Number.isFinite(order) ? order : 0;
}
export function orderedFields<T extends Pick<FieldDefinition, 'order'>>(fields: readonly T[]): T[] {
  return fields.map((field, index) => ({ field, index }))
    .sort((a, b) => fieldOrder(a.field.order) - fieldOrder(b.field.order) || a.index - b.index)
    .map(({ field }) => field);
}
