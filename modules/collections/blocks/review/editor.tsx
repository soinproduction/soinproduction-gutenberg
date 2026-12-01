import { SchemaEditor } from '../../../../core/fields/editor';
import { Component } from './component';
import { moduleInfo,schema } from './schema';
export function Edit(props: any) {
  return (
    <SchemaEditor {...props} schema={schema} Component={Component} blockName={moduleInfo.name} />
  );
}
