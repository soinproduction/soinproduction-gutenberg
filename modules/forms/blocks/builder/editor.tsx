import {registerFieldBlocks} from '../../frontend/field-blocks.js';
import { FormDesignSettings } from '../../frontend/layout-controls';
import { defaultForm } from '../../frontend/schema';
import { DeliverySettings } from '../../frontend/settings-editor';
import { SchemaEditor } from '../../../../core/fields/editor';
import { Component } from './component';
import { moduleInfo, schema } from './schema';
export function Edit(props: any) {
  return (
    <>
      <FormDesignSettings
        clientId={props.clientId}
        data={{ ...defaultForm(), ...props.data }}
        onChange={props.onChange}
        modals={props.site?.modals ?? []}
      />
      <DeliverySettings />
      <SchemaEditor {...props} schema={schema} Component={Component} blockName={moduleInfo.name} />
    </>
  );
}

registerFieldBlocks(moduleInfo.name);
