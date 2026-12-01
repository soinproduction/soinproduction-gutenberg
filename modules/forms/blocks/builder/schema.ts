import { fieldBlockNames, fieldTemplate } from '../../frontend/field-blocks';
import { fields } from '../../../../core/fields/schema';
import { defaultForm } from '../../frontend/schema';
const defaults = defaultForm();
export const schema = fields()
  .addRichText('heading', { label: 'Form heading', defaultValue: defaults.heading })
  .addRichText('submitLabel', {
    label: 'Submit label',
    defaultValue: defaults.submitLabel,
  })
  .addText('layout', {})
  .addText('redirectSource', {})
  .addNumber('redirectPageId', {})
  .addSelect('columns', {
    label: 'Columns',
    defaultValue: 1,
    choices: { 1: '1 column', 2: '2 columns', 3: '3 columns' },
  })
  .addSelect('successAction', {
    label: 'After submission',
    defaultValue: 'message',
    choices: { message: 'Message in place', redirect: 'Redirect', modal: 'Open modal' },
  })
  .addText('redirectUrl', {
    label: 'Redirect URL',
    placeholder: '/thank-you or https://example.com',
  })
  .addCustom('successModalId', { label: 'Success modal', control: 'success-modal' })
  .addRichText('successEyebrow', {
    label: 'Success label',
    defaultValue: defaults.successEyebrow,
  })
  .addRichText('successTitle', {
    label: 'Success heading',
    defaultValue: defaults.successTitle,
  })
  .addRichText('successMessage', {
    label: 'Success message',
    defaultValue: defaults.successMessage,
  })
  .addRichText('errorMessage', {
    label: 'Error message',
    defaultValue: defaults.errorMessage,
  })
  .addTrueFalse('previewSuccess', {
    label: 'Preview success message',
    defaultValue: false,
  })
  .addContentArea('content', {
    allowedBlocks: [...fieldBlockNames, 'form-engine/success'],
    initializedKey: '__fieldsInitialized',
    template: fieldTemplate as any,
  })
  .build();
export const moduleInfo = {
  name: 'site/form-builder',
  title: 'Form builder',
  icon: 'feedback',
  kind: 'component',

} satisfies import('../../../../core/modules/types').ModuleInfo;
