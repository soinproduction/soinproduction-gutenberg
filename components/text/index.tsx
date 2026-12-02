'use client';
import {Field,useField,useFieldScope} from '../../core/fields/render.js';
import {appearanceColor,textAppearance,updateAppearance,type TextAppearance} from '../../core/fields/appearance.js';
import {kit,type Props} from '../../shared/index.js';
export type TextProps=Props&{settings?:boolean;placeholder?:string;decoration?:TextAppearance['decoration'];decorationColor?:string};
function TextView({name,className,decoration='none',decorationColor}:TextProps&{name:string}){
 const scope=useFieldScope(),field=useField(name),stored=scope.value.__textStyles?.[name];
 const appearance=textAppearance(stored,{decoration,decorationColor});
 const style=appearanceColor(appearance.color)?{color:appearanceColor(appearance.color)}:undefined;
 const controls=scope.edit?.({name,field:{name,type:'custom',control:'text-appearance',label:field.field.label,order:field.field.order},value:stored??{},setValue:next=>scope.onChange?.(updateAppearance(scope.value,'__textStyles',name,next)),site:scope.site,options:{defaults:{decoration,decorationColor}}});
 return <>{controls}{appearance.decoration==='line'?<div className={['site-text-decoration flex items-start gap-4',className].filter(Boolean).join(' ')} style={style}>
  <span aria-hidden="true" className="mt-[.8em] h-px w-12 shrink-0 bg-current" style={{backgroundColor:appearanceColor(appearance.decorationColor)}}/>
  <Field name={name} as="p" className="min-w-0" style={style}/>
 </div>:<Field name={name} as="p" className={className} style={style}/>}</>;
}
/** Every Text has the same palette and optional line controls, without changing its content value. */
export const Text=kit<TextProps>('text',({label,settings,placeholder,decoration='none',decorationColor})=>({type:'richText',tag:'p',label:label??'Text',settings,placeholder,controlOptions:{textAppearanceDefaults:{decoration,decorationColor}}}),props=><TextView {...props}/>);
