import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
export async function GET(request:NextRequest){
 const id=request.nextUrl.searchParams.get('id')??'',expires=request.nextUrl.searchParams.get('expires')??'',signature=request.nextUrl.searchParams.get('signature')??'';
 const secret=process.env.PREVIEW_SECRET;
 if(!secret||secret.length<32||!/^\d+$/.test(id)||!/^\d+$/.test(expires)||Number(expires)<Date.now()/1000||Number(expires)>Date.now()/1000+900)return new NextResponse('Invalid preview',{status:401});
 const expected=createHmac('sha256',secret).update(`${id}:${expires}`).digest('hex');
 if(signature.length!==expected.length||!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))return new NextResponse('Invalid preview',{status:401});
 // A relative redirect keeps the browser on the exact host that received the cookie.
 const response=new NextResponse(null,{status:307,headers:{Location:'/preview/'+id,'Cache-Control':'private, no-store'}});
 response.cookies.set('site_preview',JSON.stringify({id,expires,signature}),{httpOnly:true,secure:request.nextUrl.protocol==='https:',sameSite:'lax',maxAge:600,path:'/preview'});
 return response;
}
