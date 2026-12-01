"use client";
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Header } from "@/components/header";
import { MovieCard } from "@/components/movie-card";
import { useSite } from "@/components/site-provider";
import type { Movie } from "@/lib/types";
import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
export default function Home() {
 const [movies,setMovies]=useState<Movie[]>([]); const {settings,categories}=useSite();
 useEffect(()=>onSnapshot(query(collection(db,"movies"),where("status","==","published")),s=>setMovies(s.docs.map(d=>({id:d.id,...d.data()} as Movie)))),[]);
 return <main><Header/><section className="hero wrap">
   <div className="eyebrow"><Sparkles size={14}/> THE WATCH PARTY EXPERIENCE</div>
   <h1>{settings.heroTitle}</h1><p>{settings.heroSubtitle}</p>
   <div className="hero-actions"><Link href="/watch-party" className="button">Start a watch party <ArrowRight size={17}/></Link><Link href="/login" className="button ghost">Explore library</Link></div>
   <div className="hero-orb orb-one"/><div className="hero-orb orb-two"/>
 </section>
 <section className="wrap library"><div className="section-head"><div><span className="eyebrow">YOUR LIBRARY</span><h2>Featured titles</h2></div><span className="muted">{movies.length} titles</span></div>
 {movies.length ? <div className="movie-grid">{movies.map(m=><MovieCard key={m.id} movie={m}/>)}</div> : <div className="empty"><div className="empty-icon">✦</div><h3>Your movie night is waiting</h3><p>Published movies and series will appear here.</p></div>}
 {categories.length>0 && <div className="category-strip">{categories.map(c=><span className="category-chip" key={c.id}>{c.name}</span>)}</div>}
 </section><footer className="footer wrap">© {new Date().getFullYear()} {settings.siteName}. Watch together.</footer></main>;
}
