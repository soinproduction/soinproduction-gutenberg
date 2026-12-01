'use client';
import { htmlNodes } from '../../../core/content/html.js';
import { richNodes } from '../../../core/content/rich-text.js';
import { Form } from '../../../modules/forms/frontend/component.js';
import { Field, useFieldScope } from '../../../core/fields/render.js';
import { ModalContext } from '../../../modules/modals/context.js';
import {useSite} from '../../../core/content/context.js';
import { useContext } from 'react';
import { buttonClasses } from '../../../core/ui/button-appearance.js';
/** The theme supplies typography/editing and modal integration; submission belongs to the module. */
export function StudioForm({
  data,
  formId = 0,
  editor = false,
  fieldsEditor,
}: {
  data: any;
  formId?: number;
  editor?: boolean;
  fieldsEditor?: React.ReactNode;
}) {
  const scope = useFieldScope();
  const site=useSite();
  const onModal = useContext(ModalContext);
  const inline = editor && scope.blockName === 'site/form-builder';
  return (
    <Form
      data={data}
      className="grid min-w-0 self-start text-foreground [&_.field]:min-h-12 [&_.field]:w-full [&_.field]:rounded-md [&_.field]:border! [&_.field]:border-input [&_.field]:bg-card [&_.field]:px-4! [&_.field]:py-3! [&_.field]:text-base [&_.field]:leading-normal [&_.field]:text-foreground [&_.field]:placeholder:text-muted-foreground [&_textarea.field]:min-h-40"
      submitClassName={buttonClasses() + ' mt-2 justify-self-start'}
      endpoint={site.runtime?.formsEndpoint}
      formId={formId}
      editor={editor}
      onModal={onModal}
      fieldsEditor={fieldsEditor}
      renderSuccess={data.successHtml ? () => htmlNodes(data.successHtml) : undefined}
      renderHeading={() =>
        inline ? <Field name="heading" inline value={data.heading} /> : richNodes(data.heading)
      }
      renderSubmit={() =>
        inline ? (
          <Field name="submitLabel" inline value={data.submitLabel} />
        ) : (
          richNodes(data.submitLabel)
        )
      }
    />
  );
}
