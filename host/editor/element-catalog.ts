/** One visible insertion choice per semantic component; saved palette namespaces stay registered. */
export function elementCatalog(elements:any[]):any[]{
 const selected=new Map<string,any>();
 for(const element of elements){
  const label=String(element.label??element.key).trim().toLowerCase();
  const kind=element.fields?.length?element.fields.map((field:any)=>field.controlOptions?.headingDefaults?'heading':field.type+':'+(field.control??'')+':'+(field.tag??'')).join('|'):element.componentKind??'unknown';
  const identity=kind+'|'+label;
  const previous=selected.get(identity);
  if(!previous||(previous.initial===false&&element.initial!==false))selected.set(identity,element);
 }
 return [...selected.values()];
}

/** Hidden aliases retain labels/isActive for existing blocks without creating extra insertion tiles. */
export function elementVariations(elements:any[],inserter=true){
 const catalog=elementCatalog(elements),visible=new Set(catalog.map(element=>element.key));
 return elements.map(({key,label,icon,data}:any,index:number)=>({name:key,title:label,icon,attributes:{element:key,data},scope:inserter&&visible.has(key)?['inserter']:[],isActive:['element'],isDefault:inserter?key===catalog[0]?.key:index===0}));
}
