'use client';
import {createContext,useContext,useRef,useState,useLayoutEffect,useCallback,useSyncExternalStore,type ReactNode,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {BREAKPOINTS,LAYOUT_BREAKPOINTS} from '../../generated/responsive.js';
import {useCanvasWidth,useViewport,useDefaultLayout} from '../../admin-ui/viewport.js';
import {syncAreaFor} from './sync-model.js';

type Store={nodes:Map<string,HTMLElement>;owners:Map<string,string>;version:number;listeners:Set<()=>void>;id:string};
const SyncContext=createContext<Store|null>(null);
export function DragSyncProvider({children}:{children:ReactNode}){
  const store=useRef<Store|null>(null);
  if(!store.current)store.current={nodes:new Map(),owners:new Map(),version:0,listeners:new Set(),id:''};
  return <SyncContext.Provider value={store.current}>{children}</SyncContext.Provider>;
}
const notify=(store:Store)=>{store.version++;store.listeners.forEach(fn=>fn());};
export function useSyncOwner(key:string,area:string){const store=useContext(SyncContext);if(!store)return area;if(!store.owners.has(key))store.owners.set(key,area);return store.owners.get(key)!;}
export function SyncArea({group,name,children,className,style,toolbarPosition}:{group:string;name:string;children:ReactNode;className?:string;style?:CSSProperties;toolbarPosition?:string}){
  const store=useContext(SyncContext);
  const ref=useCallback((node:HTMLDivElement|null)=>{
    if(!store)return;
    const key=group+':'+name;
    const hover=(active:boolean)=>{for(const [peer,area]of store.nodes)if(peer.startsWith(group+':'))area.classList.toggle('is-sync-hover',active);};
    const enter=()=>hover(true),leave=()=>hover(false);
    if(node){store.nodes.set(key,node);node.addEventListener('pointerenter',enter);node.addEventListener('pointerleave',leave);notify(store);}
    return ()=>{node?.removeEventListener('pointerenter',enter);node?.removeEventListener('pointerleave',leave);if(store.nodes.get(key)===node){store.nodes.delete(key);notify(store);}};
  },[store,group,name]);
  return <div ref={ref} className={className} style={style} data-toolbar-position={toolbarPosition} data-site-drag-sync={group} data-sync-area={name}>{children}</div>;
}

/** The portal target stays stable; changing area moves its host, preserving component state. */
export function SyncedColumn({group,column,palette,areas,index,editor=false,children}:{group:string;column:any;palette:any;areas:{name:string}[];index:number;editor?:boolean;children:ReactNode}){
  const store=useContext(SyncContext),source=useRef<HTMLSpanElement>(null),[host,setHost]=useState<HTMLDivElement|null>(null),[width,setWidth]=useState(0),canvas=useCanvasWidth(),selected=useViewport(),defaultLayout=useDefaultLayout();
  const subscribe=useCallback((listener:()=>void)=>{store?.listeners.add(listener);return ()=>{store?.listeners.delete(listener);};},[store]);
  const snapshot=useCallback(()=>store?.version??0,[store]);
  const version=useSyncExternalStore(subscribe,snapshot,()=>0);
  const area=syncAreaFor(editor&&defaultLayout?{...column,responsive:{}}:column,palette,areas,editor?(selected?BREAKPOINTS[selected as keyof typeof BREAKPOINTS]:canvas||width):width,BREAKPOINTS,LAYOUT_BREAKPOINTS);
  useLayoutEffect(()=>{
    if(!store||!source.current)return;
    const node=source.current.ownerDocument.createElement('div');node.className='site-sync-column-host';node.style.display='contents';
    setHost(node);
    return ()=>node.remove();
  },[store]);
  useLayoutEffect(()=>{
    const view=source.current?.ownerDocument.defaultView;if(!view)return;
    const update=()=>setWidth(view.innerWidth);update();view.addEventListener('resize',update);
    return ()=>view.removeEventListener('resize',update);
  },[]);
  useLayoutEffect(()=>{
    if(!host||!store)return;
    const target=store.nodes.get(group+':'+area);if(!target)return;
    host.dataset.syncOrder=String(index);
    const before=Array.from(target.children).find(node=>node!==host&&node.classList.contains('site-sync-column-host')&&Number((node as HTMLElement).dataset.syncOrder)>index)??null;
    const active=host.ownerDocument.activeElement as HTMLElement|null;
    if(host.parentElement!==target||host.nextElementSibling!==before){
      const move=(target as HTMLElement & {moveBefore?:(node:Node,before:Node|null)=>void}).moveBefore;
      if(move&&host.isConnected)move.call(target,host,before);else target.insertBefore(host,before);
      if(active&&host.contains(active)&&host.ownerDocument.activeElement!==active)active.focus({preventScroll:true});
    }
  },[host,store,group,area,index,version]);
  return <><span ref={source} hidden data-sync-source=""/>{host?createPortal(children,host):children}</>;
}
export function SyncColumnOwner({group,id,area,initialArea,children}:{group:string;id:string;area:string;initialArea:string;children:ReactNode}){
  return useSyncOwner(group+':'+id,initialArea)===area?<>{children}</>:null;
}
