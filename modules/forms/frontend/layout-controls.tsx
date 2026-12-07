import { OrderedInspectorControls } from '../../../core/editor/inspector.js';
import { SelectControl } from '../../../ui/select.js';
import { fieldWidths } from './schema.js';
declare const wp: any;
const layouts = [
  [100],
  [50, 50],
  [33.3333, 33.3333, 33.3333],
  [60, 40],
  [40, 60],
  [25, 75],
  [75, 25],
  [25, 25, 25, 25],
];
export function WidthPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const selected=fieldWidths.find(width=>Math.abs(value-width)<0.01)??value;
  return <SelectControl label="Field width" value={String(selected)} options={fieldWidths.map(width=>({value:String(width),label:Math.round(width)+'%'}))}
    onChange={(next:string)=>onChange(Number(next))} />;
}
export function LayoutPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (widths: number[]) => void;
}) {
  return <SelectControl label="Layout preset" value={value} help="Applies to existing fields in order. Each field can have its own width."
    options={[{value:'',label:'Custom layout'},...layouts.map(widths=>({value:widths.map(Math.round).join(' / '),label:widths.map(Math.round).join(' / ')}))]}
    onChange={(next:string)=>{const widths=layouts.find(widths=>widths.map(Math.round).join(' / ')===next);if(widths)onChange(widths);}} />;
}
export function FormDesignSettings({
  data,
  clientId,
  onChange,
  modals = [],
}: {
  data: any;
  clientId: string;
  onChange: (next: any) => void;
  modals?: any[];
}) {
  const { PanelBody, TextControl, ToggleControl, Button, ComboboxControl } =
    wp.components;
  const { RichText } = wp.blockEditor;
  const set = (key: string, value: any) =>
    onChange({
      ...Object.fromEntries(Object.entries(data).filter(([name]) => name !== 'fields')),
      [key]: value,
    });
  const registry = wp.data.useRegistry();
  const pages =
    wp.data.useSelect(
      (select: any) =>
        select('core').getEntityRecords('postType', 'page', {
          per_page: -1,
          status: 'publish',
          orderby: 'title',
          order: 'asc',
        }),
      []
    ) ?? [];
  const applyLayout = (widths: number[]) => {
    const children = registry.select('core/block-editor').getBlocks(clientId);
    let index = 0;
    children.forEach((block: any) => {
      if (
        block.name.startsWith('form-engine/field-') &&
        !['hidden', 'metric'].includes(block.name.slice('form-engine/field-'.length))
      )
        registry.dispatch('core/block-editor').updateBlockAttributes(block.clientId, {
          field: { ...block.attributes.field, width: widths[index++ % widths.length] },
        });
    });
    onChange({
      ...Object.fromEntries(Object.entries(data).filter(([name]) => name !== 'fields')),
      columns: Math.min(widths.length, 3),
      layout: widths.map(Math.round).join(' / '),
    });
  };
  const editMessage = () => {
    const children = registry.select('core/block-editor').getBlocks(clientId);
    if (!children.some((b: any) => b.name === 'form-engine/success')) {
      const block = wp.blocks.createBlock('form-engine/success', {}, [
        wp.blocks.createBlock('core/paragraph', { content: data.successEyebrow ?? '' }),
        wp.blocks.createBlock('core/heading', {
          content: data.successTitle ?? 'Thank you!',
          level: 2,
        }),
        wp.blocks.createBlock('core/paragraph', { content: data.successMessage ?? '' }),
      ]);
      registry.dispatch('core/block-editor').insertBlocks(block, children.length, clientId, false);
    }
    set('previewSuccess', true);
  };
  const action = data.successAction ?? 'message';
  const rich = (key: string, label: string) => (
    <div className="fe-rich-setting">
      <span className="fe-setting-label">{label}</span>
      <RichText
        tagName="div"
        aria-label={label}
        value={data[key] ?? ''}
        onChange={(v: string) => set(key, v)}
        allowedFormats={['core/bold', 'core/italic', 'core/link']}
      />
    </div>
  );
  return (
    <OrderedInspectorControls>
      <PanelBody title="Form layout" initialOpen>
        <LayoutPicker value={data.layout ?? ''} onChange={applyLayout} />
        {rich('heading', 'Heading')}
        {rich('submitLabel', 'Submit button')}
      </PanelBody>
      <PanelBody title="After submission" initialOpen>
        <wp.components.__experimentalToggleGroupControl label="After submission" isBlock value={action}
          onChange={(next:string)=>set('successAction',next)} __next40pxDefaultSize __nextHasNoMarginBottom>
          {[{value:'message',label:'Message'},{value:'redirect',label:'Redirect'},{value:'modal',label:'Modal'}].map(item=>
            <wp.components.__experimentalToggleGroupControlOption key={item.value} value={item.value} label={item.label} />)}
        </wp.components.__experimentalToggleGroupControl>
        {action === 'redirect' ? (
          <>
            <SelectControl
              label="Destination"
              value={data.redirectSource ?? 'url'}
              options={[
                { label: 'Website page', value: 'page' },
                { label: 'Custom URL', value: 'url' },
              ]}
              onChange={(v: string) => set('redirectSource', v)}
            />
            {data.redirectSource === 'page' ? (
              <ComboboxControl
                label="Redirect page"
                value={String(data.redirectPageId ?? '')}
                options={pages.map((p: any) => ({
                  label: p.title.rendered.replace(/<[^>]*>/g, ''),
                  value: String(p.id),
                }))}
                onChange={(v: string) => set('redirectPageId', Number(v))}
              />
            ) : (
              <TextControl
                label="Redirect URL"
                value={data.redirectUrl ?? ''}
                placeholder="/thank-you or https://example.com"
                onChange={(v: string) => set('redirectUrl', v)}
              />
            )}
          </>
        ) : action === 'modal' ? (
          <>
            <SelectControl
              label="Success modal"
              value={data.successModalId ?? 0}
              options={[
                { label: 'Choose a published modal', value: 0 },
                ...modals.map((m) => ({ label: m.title, value: m.id })),
              ]}
              onChange={(v: string) => set('successModalId', Number(v))}
            />
            {Number(data.successModalId) > 0 && (
              <Button
                variant="link"
                href={'post.php?post=' + data.successModalId + '&action=edit'}
                target="_blank"
              >
                Edit modal in Gutenberg ↗
              </Button>
            )}
            <Button variant="link" href="post-new.php?post_type=site_modal" target="_blank">
              Create modal ↗
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={editMessage}>
              Edit success content
            </Button>
            <p className="fe-help">
              Build the message on the canvas with headings, images and buttons.
            </p>
            <ToggleControl
              label="Preview success message"
              checked={Boolean(data.previewSuccess)}
              onChange={(v: boolean) => set('previewSuccess', v)}
            />
          </>
        )}
      </PanelBody>
      <PanelBody title="Error message" initialOpen={false}>
        {rich('errorMessage', 'Message shown if submission fails')}
      </PanelBody>
    </OrderedInspectorControls>
  );
}
