import {useEffect,useRef,type ReactNode,type CSSProperties} from 'react';
import {Plus} from 'lucide-react';
/** The same framed add tile for lists, galleries and manually authored records. */
export function CollectionAppender({label='Add item',className='',style,shape,onAdd}:{label?:string;className?:string;style?:CSSProperties;shape?:ReactNode;onAdd:()=>void}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const node=ref.current!,parent=node.parentElement!,win=node.ownerDocument.defaultView!;
  const sibling=Array.from(parent.children).reverse().find(element=>element!==node&&!element.classList.contains('site-item-settings')) as HTMLElement|undefined;
  if(!sibling)return;
  const measure=()=>{for(const [key,value] of [['width',sibling.offsetWidth],['height',sibling.offsetHeight]] as const){if(value>0){const size=value+'px',name='--site-collection-add-'+key;if(node.style.getPropertyValue(name)!==size)node.style.setProperty(name,size);}}};
  measure();const observer=new win.ResizeObserver(measure);observer.observe(sibling);return()=>observer.disconnect();
 },[shape]);
 return <div ref={ref} style={style} role="button" tabIndex={0} className={'site-record-add site-collection-add '+className} aria-label={label} contentEditable={false}
 onClick={event=>{event.stopPropagation();onAdd();}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();onAdd();}}}>
 <div className="site-record-add-shape" aria-hidden="true" inert>{shape}</div>
 <svg className="site-record-add-frame" aria-hidden="true"><rect rx="2"/></svg>
 <span className="site-record-add-label"><Plus aria-hidden="true" size={24} strokeWidth={1.5}/></span>
 </div>;
}
