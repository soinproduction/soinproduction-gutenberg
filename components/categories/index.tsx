'use client';
import { createContext, useContext, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { FieldScope, Relationship, useField, useFieldScope, useRelatedRecord } from '../../core/fields/render.js';
import { relationshipRecords } from '../../core/fields/records.js';
import { selectedRecords } from '../../core/relationships/selection.js';
import { CategoryContext, categoryRecordCount, categoryContent, categoryContentKey, setCategoryContent, type CategoryValue } from '../../core/fields/category.js';
import { collectFields } from '../../schema/index.js';
import { kit, addClasses, addStyle, type Props, type AddButton } from '../../shared/index.js';

type Tabs = { active: string; select: (key: string) => void; rows: CategoryValue[]; root: RefObject<HTMLDivElement | null>; id: string; taxonomy: string; panels: boolean; counts: Record<string, number | undefined>; countClassName?: string };
const TabsContext = createContext<Tabs | null>(null);
function CategoryTab({ children, className }: { children: ReactNode; className?: string }) {
  const record = useRelatedRecord(), tabs = useContext(TabsContext)!;
  if (!record.id) return <span className={className}>{children}</span>;
  const category = { ...record, taxonomy: tabs.taxonomy }, key = categoryContentKey(category);
  return <button type="button" role="tab" className={className} data-category-index={record.index}
    id={`${tabs.id}-tab-${record.index}`} aria-controls={tabs.panels ? `${tabs.id}-panel-${record.index}` : undefined}
    aria-selected={tabs.active === key} tabIndex={tabs.active === key ? 0 : -1}
    onClick={() => tabs.select(key)} onFocus={() => tabs.select(key)}
    onKeyDown={event => {
      if ((event.target as HTMLElement).closest('[contenteditable=true]')) return;
      const count = tabs.rows.length;
      const next = event.key === 'ArrowRight' ? (record.index + 1) % count
        : event.key === 'ArrowLeft' ? (record.index + count - 1) % count
        : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1;
      if (next < 0) return;
      event.preventDefault(); tabs.select(categoryContentKey(tabs.rows[next]));
      tabs.root.current?.querySelector<HTMLElement>(`[role=tab][data-category-index="${next}"]`)?.focus();
    }}>{children}{tabs.counts[key] !== undefined && <span className={tabs.countClassName}>{tabs.counts[key]}</span>}</button>;
}
function CategoryPanel({ name, category, children, className, index }: { name: string; category: CategoryValue; children: ReactNode; className?: string; index: number }) {
  const parent = useFieldScope(), tabs = useContext(TabsContext)!;
  const field = parent.schema.find(field => field.name === name)!;
  const active = tabs.active === categoryContentKey(category);
  // Only the active editor panel mounts its sidebar controls. Public panels stay in the document.
  if (parent.edit && !active) return null;
  return <div role="tabpanel" id={`${tabs.id}-panel-${index}`} aria-labelledby={`${tabs.id}-tab-${index}`} hidden={!active} className={className}>
    <CategoryContext.Provider value={category}>
      <FieldScope {...parent} schema={field.fields ?? []} resolvedValue={undefined}
        value={categoryContent(parent.value, name, category)}
        onChange={next => parent.onChange?.(setCategoryContent(parent.value, name, category, next))}>
        {children}
      </FieldScope>
    </CategoryContext.Provider>
  </div>;
}

/** Ordered taxonomy terms or local tabs, with optional independently stored child fields. */
export const Categories = kit<Props & AddButton & {
  taxonomy: string; manual?: boolean; max?: number; mode?: 'list' | 'tabs'; itemClassName?: string;
  tab?: ReactNode; tabsClassName?: string; contentClassName?: string; children: ReactNode;
  countField?: string; countClassName?: string;
}>(
  'categories',
  ({ label, taxonomy, manual, max, tab, children }) => ({
    type: 'relationship', label: label ?? 'Categories', taxonomy, manual, max, defaultValue: [],
    ...(tab !== undefined ? { fields: collectFields(children) } : {}),
    controlOptions: { manualLabel: 'Add custom tab', manualTitle: 'New tab' },
  }),
  ({ name, label = 'Categories', className, children, buttonPosition, buttonText = 'Add tab', mode = 'list', itemClassName, tab, tabsClassName, contentClassName, countField, countClassName }) => {
    const parent = useFieldScope(), scope = useField(name), root = useRef<HTMLDivElement>(null), [selected, select] = useState<string | null>(null);
    const id = 'categories-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const rows = selectedRecords(scope.value, relationshipRecords(scope.field, scope.site)).map(record => ({ ...record, taxonomy: scope.field.taxonomy! }));
    const counts = Object.fromEntries(rows.map(row => [categoryContentKey(row), countField ? categoryRecordCount(parent.value, name, row, scope.field, countField, scope.site) : undefined]));
    const active = rows.some(row => categoryContentKey(row) === selected) ? selected! : rows[0] ? categoryContentKey(rows[0]) : '';
    if (mode !== 'tabs') return <Relationship name={name} className={className}
      options={{ addClass: addClasses(buttonPosition), addStyle: addStyle(buttonPosition), addText: buttonText }}>{children}</Relationship>;
    const tabs = <div role="tablist" style={parent.edit && addStyle(buttonPosition) ? {position:'relative'} : undefined} aria-label={label} className={tab === undefined ? className : tabsClassName}>
      <Relationship name={name} className="contents" options={{ addClass: addClasses(buttonPosition), addStyle: addStyle(buttonPosition), addText: buttonText,
        shape: <span className={itemClassName}>{buttonText}</span> }}>
        <CategoryTab className={itemClassName}>{tab === undefined ? children : tab}</CategoryTab>
      </Relationship>
    </div>;
    return <TabsContext.Provider value={{ active, select, rows, root, id, taxonomy: scope.field.taxonomy!, panels: tab !== undefined, counts, countClassName }}>
      <div ref={root} className={tab === undefined ? 'contents' : className}>
        {tabs}
        {tab !== undefined && rows.map((category, index) => <CategoryPanel key={categoryContentKey(category)} name={name} category={category} index={index} className={contentClassName}>{children}</CategoryPanel>)}
      </div>
    </TabsContext.Provider>;
  }
);
