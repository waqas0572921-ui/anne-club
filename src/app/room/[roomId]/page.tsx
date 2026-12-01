"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/header";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";
import { auth } from "@/lib/firebase";
export default function Room(){
 const {roomId}=useParams<{roomId:string}>();const [token,setToken]=useState("");const [error,setError]=useState("");
 useEffect(()=>{(async()=>{try{const user=auth.currentUser;if(!user)throw new Error("Please sign in first.");const idToken=await user.getIdToken();const r=await fetch("/api/livekit/token",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${idToken}`},body:JSON.stringify({room:roomId})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Could not join room.");setToken(data.token);}catch(e:any){setError(e.message);}})();},[roomId]);
 return <main><Header/><section className="wrap room-page"><h1>Watch party room</h1>{error?<div className="empty">{error}</div>:token?<LiveKitRoom token={token} serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL} connect audio video><VideoConference/></LiveKitRoom>:<div className="empty">Connecting to room…</div>}</section></main>
}
