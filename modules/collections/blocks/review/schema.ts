import { actionArea } from '../../../../core/fields/presets';
import { fields } from '../../../../core/fields/schema';
export const schema = fields()
  .addRichText('author', { label: 'Author', recordField: 'title' })
  .addRichText('category', { label: 'Category' })
  .addRichText('text', { label: 'Review' })
  .addImage('image', { label: 'Image', settings: true, storage: 'url' })
  .addRichText('alt', { label: 'Image description', settings: true })
  .addRichText('note', { label: 'Note', settings: true })
  .addTrueFalse('example', { label: 'Example review', settings: true, defaultValue: false })
  .addFields(actionArea())
  .build();

export const moduleInfo = {
  name: 'site/review-details',
  title: 'Review card',
  icon: 'format-quote',
  kind: 'component',

} satisfies import('../../../../core/modules/types').ModuleInfo;
