import {getModal} from '../../../../cms/server.js';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;if(!/^\d+$/.test(id))return Response.json({error:'Not found'},{status:404});const modal=await getModal(id);return Response.json(modal??{error:'Not found'},{status:modal?200:404,headers:{'Cache-Control':'no-store'}});}
