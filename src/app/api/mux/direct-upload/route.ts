import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server-auth";
export const runtime = "nodejs";
export async function POST(req:NextRequest){
 try{
  await requireAdmin(req);
  const id=process.env.MUX_TOKEN_ID,secret=process.env.MUX_TOKEN_SECRET;
  if(!id||!secret)return NextResponse.json({error:"Mux credentials are not configured."},{status:503});
  const auth=Buffer.from(`${id}:${secret}`).toString("base64");
  const response=await fetch("https://api.mux.com/video/v1/uploads",{method:"POST",headers:{"Authorization":`Basic ${auth}`,"Content-Type":"application/json"},body:JSON.stringify({cors_origin:process.env.APP_URL||"*",new_asset_settings:{playback_policy:["public"],video_quality:"basic"}})});
  const data=await response.json();if(!response.ok)return NextResponse.json({error:data.error?.messages?.[0]||"Mux upload creation failed."},{status:response.status});
  return NextResponse.json({uploadUrl:data.data.url,uploadId:data.data.id});
 }catch(e:any){return NextResponse.json({error:e.message||"Unauthorized."},{status:401});}
}
