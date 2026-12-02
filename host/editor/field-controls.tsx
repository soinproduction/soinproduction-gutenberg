import { componentControls } from '../../generated/editor';

/** Controls are connected from the manifests of imported Kit components. */
export function siteFieldEditor(props: any, scope: any) {
  const Control = componentControls[props.field.control];
  return Control ? <Control {...props} scope={scope} /> : null;
}
