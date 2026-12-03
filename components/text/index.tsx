'use client';
import {Field,useField,useFieldScope} from '../../core/fields/render.js';
import {appearanceColor,textFontSize,textAppearance,updateAppearance,type TextAppearance} from '../../core/fields/appearance.js';
import {kit,type Props} from '../../shared/index.js';
export type TextProps=Props&{'aria-hidden'?:boolean|'true'|'false';fontSize?:string;settings?:boolean;placeholder?:string;decoration?:TextAppearance['decoration'];decorationColor?:string};
function TextView({name,className,decoration='none',decorationColor,fontSize,'aria-hidden':ariaHidden}:TextProps&{name:string}){
 const scope=useFieldScope(),field=useField(name),stored=scope.value.__textStyles?.[name];
 const appearance=textAppearance(stored,{decoration,decorationColor,fontSize});
 const color=appearanceColor(appearance.color),size=textFontSize(appearance.fontSize);
 const style=color||size?{...(color?{color}:{}),...(size?{fontSize:size}:{})}:undefined;
 const controls=scope.edit?.({name,field:{name,type:'custom',control:'text-appearance',label:field.field.label,order:field.field.order},value:stored??{},setValue:next=>scope.onChange?.(updateAppearance(scope.value,'__textStyles',name,next)),site:scope.site,options:{fontSize:true,defaults:{decoration,decorationColor,fontSize}}});
 return <>{controls}{appearance.decoration==='line'?<div className={['site-text-decoration flex items-start gap-4',className].filter(Boolean).join(' ')} style={style} aria-hidden={ariaHidden}>
  <span aria-hidden="true" className="mt-[.8em] h-px w-12 shrink-0 bg-current" style={{backgroundColor:appearanceColor(appearance.decorationColor)}}/>
  <Field name={name} as="p" className="min-w-0" style={style}/>
 </div>:<Field name={name} as="p" className={className} style={style} aria-hidden={ariaHidden}/>}</>;
}
/** Every Text has the same palette and optional line controls, without changing its content value. */
export const Text=kit<TextProps>('text',({label,settings,placeholder,decoration='none',decorationColor,fontSize})=>({type:'richText',tag:'p',label:label??'Text',settings,placeholder,controlOptions:{textAppearanceDefaults:{decoration,decorationColor,...(fontSize?{fontSize}:{})}}}),props=><TextView {...props}/>);
