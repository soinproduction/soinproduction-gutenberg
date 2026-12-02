'use client';
import {Field,useField,useFieldScope} from '../../core/fields/render.js';
import {appearanceColor,updateAppearance} from '../../core/fields/appearance.js';
import {kit,type Props} from '../../shared/index.js';
/** Icon choices stay in the original field; palette colors use independent metadata. */
export const Icon=kit<Props&{default?:string;settings?:boolean}>('icon',({label,default:fallback,settings})=>({type:'icon',label:label??'Icon',defaultValue:fallback,settings,controlOptions:{iconAppearance:true}}),({name,className})=>{
 const scope=useFieldScope(),field=useField(name),stored=scope.value.__iconColors?.[name];
 return <>{scope.edit?.({name,field:{name,type:'custom',control:'icon-appearance',label:field.field.label,order:field.field.order},value:stored??'',setValue:next=>scope.onChange?.(updateAppearance(scope.value,'__iconColors',name,next)),site:scope.site})}<Field name={name} className={className} options={{color:appearanceColor(stored)}}/></>;
});
