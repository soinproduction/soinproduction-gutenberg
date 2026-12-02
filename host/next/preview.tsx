import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { getPreview, getPreviewSite } from '../cms/server.js';
import { SiteShell } from '../../generated/adapters.js';
import { BlockList } from '../rendering/block-list.js';
export const metadata={title:'Preview',robots:{index:false,follow:false}};
export default async function Preview({params}:{params:Promise<{id:string}>}){
 const {id}=await params;let token;try{token=JSON.parse((await cookies()).get('site_preview')?.value??'null');}catch{notFound();}
 if(!token||token.id!==id||Number(token.expires)<Date.now()/1000)notFound();
 const [page,site]=await Promise.all([getPreview(`preview/${id}?expires=${token.expires}&signature=${token.signature}`),getPreviewSite()]);
 if(!page)notFound();
 if(page.type==='site_modal'){const previewModal={id:page.id,title:page.title,slug:page.slug,blocks:page.blocks};return <SiteShell site={{...site,modals:[...(site.modals??[]).filter((m:any)=>m.id!==page.id),previewModal]}} record={page.record} initialModal={page.id}><p className="p-6">Modal preview</p></SiteShell>;}
 return <SiteShell site={site} record={page.record}><div className="border-b border-border bg-background px-6 py-3 text-center text-sm">Preview</div><BlockList blocks={page.blocks} record={page.record} site={site}/></SiteShell>;
}
