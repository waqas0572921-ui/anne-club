"use client";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Header } from "@/components/header";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
export default function MoviePage(){
 const {id}=useParams<{id:string}>();const [movie,setMovie]=useState<any>(null);const router=useRouter();
 useEffect(()=>onSnapshot(doc(db,"movies",id),s=>setMovie(s.exists()?{id:s.id,...s.data()}:null)),[id]);
 if(!movie)return <main><Header/><div className="wrap empty">Loading title…</div></main>;
 return <main><Header/><section className="wrap detail"><Link href="/" className="muted">← Back to library</Link><h1>{movie.title}</h1><p>{movie.description}</p>{movie.playbackId?<div className="video-frame"><iframe src={`https://stream.mux.com/${movie.playbackId}.m3u8`} title={movie.title} allow="autoplay; fullscreen; picture-in-picture" /></div>:<div className="empty">Video is not connected yet. Add a Mux playback ID from Admin.</div>}<button className="button" onClick={()=>router.push(`/watch-party?movie=${id}`)}>Watch with friends</button></section></main>
}
