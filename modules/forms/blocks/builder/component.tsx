'use client';
import { fieldsFromBlocks } from '../../frontend/field-blocks';
import { ContentContext } from '../../../../core/content/context';
import { ContentArea, useValues } from '../../../../core/fields/render';
import { StudioForm } from '../../../../components/forms/implementation/component';
import { useContext } from 'react';

export function Component() {
  const context = useContext(ContentContext);
  const data = useValues();
  return (
    <div className={'mx-auto max-w-5xl py-6' + (data.previewSuccess ? ' fe-preview-success' : '')}>
      <StudioForm
        data={{
          ...data,
          successHtml: (context.site.forms ?? []).find(
            (f: any) => Number(f.id) === Number(context.record.id)
          )?.data?.successHtml,
          fields: fieldsFromBlocks(context.innerBlocks),
        }}
        editor={context.editor}
        formId={context.record.id ?? 0}
        fieldsEditor={
          context.editor ? <ContentArea name="content" className="fe-native-fields" /> : undefined
        }
      />
    </div>
  );
}
