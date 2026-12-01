import { NextRequest, NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { requireUser } from "@/lib/server-auth";
export const runtime = "nodejs";
export async function POST(req:NextRequest){
 try{
  const user=await requireUser(req);const {room}=await req.json();
  if(typeof room!=="string"||!/^[a-zA-Z0-9_-]{3,80}$/.test(room))return NextResponse.json({error:"Invalid room name."},{status:400});
  const key=process.env.LIVEKIT_API_KEY,secret=process.env.LIVEKIT_API_SECRET;
  if(!key||!secret)return NextResponse.json({error:"LiveKit server credentials are not configured."},{status:503});
  const at=new AccessToken(key,secret,{identity:user.uid,name:user.name||user.email||"Guest",ttl:"2h"});
  at.addGrant({roomJoin:true,room,canPublish:true,canSubscribe:true});
  return NextResponse.json({token:await at.toJwt()});
 }catch(e:any){return NextResponse.json({error:e.message||"Unauthorized."},{status:401});}
}
