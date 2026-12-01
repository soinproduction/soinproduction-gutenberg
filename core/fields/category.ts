import { createContext } from 'react';
import type { FieldDefinition } from './schema.js';
import { relationshipRecords, latestRecords } from './records.js';
import { selectedRecords } from '../relationships/selection.js';

export type CategoryValue = { id: string | number; taxonomy: string; title?: string; manual?: boolean };
export const CategoryContext = createContext<CategoryValue | null>(null);
export const categoryContentKey = (category: CategoryValue) => category.manual
  ? `manual:${category.id}` : `term:${category.taxonomy}:${category.id}`;
export function categoryContent(data: any, name: string, category: CategoryValue) {
  return data[name + 'Content']?.[categoryContentKey(category)] ?? {};
}
export function setCategoryContent(data: any, name: string, category: CategoryValue, content: any) {
  const field = name + 'Content';
  return { ...data, [field]: { ...data[field], [categoryContentKey(category)]: content } };
}
export function recordsForCategory(records: any[], category: CategoryValue) {
  if (category.manual) return [];
  return records.filter(record => Array.isArray(record[category.taxonomy]) &&
    record[category.taxonomy].some((id: any) => Number(id) === Number(category.id)));
}

/** Count the same eligible rows rendered by a named child Records field. */
export function categoryRecordCount(data: any, name: string, category: CategoryValue, field: FieldDefinition, childName: string, site: any): number | undefined {
  const child = field.fields?.find(item => item.name === childName && item.type === 'relationship');
  if (!child) return undefined;
  const content = categoryContent(data, name, category);
  const options = child.controlOptions ?? {};
  let library = relationshipRecords(child, site);
  if (options.fromCategory) library = recordsForCategory(library, category);
  if (!category.manual && Number(options.latest) > 0 && content[String(options.modeField)] !== 'manual') {
    return latestRecords(library, Number(options.latest)).length;
  }
  return selectedRecords(content[childName], library).length;
}
