'use client';
import type { ListLoading } from '../list/loading.js';
import { FieldScope, useFieldScope, Relationship, type RecordTemplate } from '../../core/fields/render.js';
import { CategoryContext, recordsForCategory } from '../../core/fields/category.js';
import { useContext, useEffect, useId, useRef } from 'react';
import { CollectionMotionContext, mountCollectionMotion } from '../../core/ui/collection-motion.js';
import { mountRecordSelection } from '../../core/ui/record-selection.js';
import { BREAKPOINTS } from '../../generated/responsive.js';
import { kit, type Props, type AddButton, addClasses, addStyle } from '../../shared/index.js';

/** Linked or local cards; fromCategory scopes the picker to its containing category. */
export const Records = kit<Props & AddButton & {
  type: string; max?: number; manual?: boolean; fromCategory?: boolean; latest?: number; modeField?: string;
  motion?: boolean; displaySettings?: boolean; perPage?: number; loading?: ListLoading; children: RecordTemplate;
  selectable?: boolean | string; autoplay?: number; hoverPreview?: boolean; motionStateAttribute?: string;
}>(
  'records',
  ({ label, type, max, manual, latest, modeField, fromCategory }) => ({
    controlOptions: { latest, modeField, fromCategory }, type: 'relationship', label: label ?? 'Records', postType: type, max, manual, defaultValue: [],
  }),
  ({ name, className, children, buttonPosition, buttonText = 'Add card', displaySettings, perPage, loading, fromCategory, selectable = false, autoplay, hoverPreview, motionStateAttribute, motion }) => {
    const root = useRef<HTMLDivElement>(null), id = 'records-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const parent = useFieldScope(), category = useContext(CategoryContext);
    const inheritedMotion = useContext(CollectionMotionContext);
    const animateLayout = !parent.edit && (motion ?? (inheritedMotion?.name === name && inheritedMotion.enabled));
    useEffect(() => animateLayout && root.current ? mountCollectionMotion(root.current) : undefined, [animateLayout]);
    useEffect(() => selectable && root.current ? mountRecordSelection(root.current, { selectable, autoplay, hoverPreview, motionStateAttribute }, BREAKPOINTS, Boolean(parent.edit)) : undefined, [selectable, autoplay, hoverPreview, motionStateAttribute, Boolean(parent.edit)]);
    const field = parent.schema.find(field => field.name === name)!;
    const key = field.collection ?? (field.postType ?? 'post') + 's';
    const scoped = Boolean(fromCategory && category);
    const site = scoped ? { ...parent.site, [key]: recordsForCategory(parent.site[key] ?? [], category!) } : parent.site;
    const schema = scoped ? parent.schema.map(item => item.name !== name ? item : {
      ...item, manual: category!.manual || item.manual,
      label: category!.title ? `${item.label ?? 'Records'} · ${category!.title}` : item.label,
      controlOptions: { ...item.controlOptions, ...(category!.manual ? { manualOnly: true, latest: undefined } : {}) },
    }) : parent.schema;
    const display = displaySettings ? parent.value[name + 'Display'] ?? {} : {};
    return <FieldScope {...parent} site={site} schema={schema} resolvedValue={undefined}>
      <Relationship name={name} className={className} perPage={display.perPage ?? perPage}
        loadMoreButton={display.button} loading={display.loading === 'all' ? undefined : display.loading ?? loading}
        options={{ rootRef: root, containerProps: { ...(selectable ? { id, 'data-records-selectable': '' } : {}), ...(animateLayout ? { 'data-records-layout': '' } : {}) }, addClass: addClasses(buttonPosition), addStyle: addStyle(buttonPosition), addText: buttonText }}>{children}</Relationship>
    </FieldScope>;
  }
);
