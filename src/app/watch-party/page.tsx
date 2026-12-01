"use client";
import { useState } from "react";
import { Header } from "@/components/header";
import { Video, Users, Copy } from "lucide-react";
export default function WatchParty(){
 const [room,setRoom]=useState("");const [created,setCreated]=useState(false);
 function create(){const id=Math.random().toString(36).slice(2,9);setRoom(id);setCreated(true);}
 return <main><Header/><section className="wrap party-page"><span className="eyebrow">TOGETHER, FROM ANYWHERE</span><h1>Start a watch party</h1><p className="muted">Create a room, invite friends, and enjoy a synchronized watch session.</p><div className="party-cards"><div className="panel party-card"><Users size={26}/><h3>Group room</h3><p>Invite up to the room limit configured by your LiveKit plan.</p><button className="button" onClick={create}>Create room</button>{created&&<div className="room-code"><strong>Room: {room}</strong><button className="icon-button" onClick={()=>navigator.clipboard.writeText(`${location.origin}/room/${room}`)}><Copy size={16}/></button></div>}</div><div className="panel party-card"><Video size={26}/><h3>Voice & video</h3><p>Camera and microphone are enabled only after each guest grants browser permission.</p><span className="muted tiny">LiveKit credentials required</span></div></div></section></main>
}
