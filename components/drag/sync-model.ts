import type {FieldDefinition} from '../../core/fields/schema.js';

/** One native block pool; each named Drag is a presentation area of that pool. */
export function syncDragFields(schema: FieldDefinition[]): FieldDefinition[] {
  const drags=schema.filter(field=>field.control==='kit-drag');
  if(!drags.some(field=>field.controlOptions?.sync))return schema;
  const key=(field:FieldDefinition)=>field.controlOptions?.sync===true?'section':String(field.controlOptions?.sync??'').trim();
  const group=key(drags[0]);
  if(!group||drags.some(field=>key(field)!==group))throw new Error('Drag areas in a synchronized section must share the same sync value');
  const first=drags[0],options=first.controlOptions!;
  for(const field of drags)for(const setting of ['grid','mobileGrid','gap','maxCol'])
    if(field.controlOptions?.[setting]!==options[setting])throw new Error(`Synchronized Drag areas need the same ${setting}`);
  const palettes:any[]=[],elements:any[]=[];
  for(const field of drags){
    for(const palette of field.controlOptions?.palettes as any[]??[]){
      if(palettes.some(item=>item.name===palette.name))throw new Error(`Duplicate synchronized Cols name "${palette.name}"`);
      palettes.push({...palette,syncArea:field.name});
    }
    for(const element of field.elements??[]){
      if(elements.some(item=>item.key===element.key))throw new Error(`Duplicate synchronized element "${element.key}"`);
      elements.push(element);
    }
  }
  if(!palettes.length)throw new Error('Synchronized Drag areas need named Cols');
  const areas=drags.map(field=>({name:field.name,label:field.label??field.name}));
  return schema.map(field=>!drags.includes(field)?field:{...field,elements,controlOptions:{...field.controlOptions,sync:group,syncPrimary:field===first,syncAreas:areas,palettes}});
}

/** Responsive routes use the same independent screen ranges as column placements. */
export function syncAreaFor(column:any,palette:any,areas:{name:string}[],width:number,breakpoints:Record<string,number>,names:readonly string[]) {
  const sorted=names.filter(name=>Number.isFinite(breakpoints[name])).sort((a,b)=>breakpoints[a]-breakpoints[b]);
  const range=[...sorted].reverse().find(name=>width>=breakpoints[name])??sorted[0];
  const requested=column.responsive?.[range]?.syncArea??column.syncArea??palette?.syncArea;
  return areas.some(area=>area.name===requested)?requested:areas.some(area=>area.name===palette?.syncArea)?palette.syncArea:areas[0]?.name;
}
