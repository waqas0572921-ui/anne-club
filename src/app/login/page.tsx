"use client";
import { useState } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import Link from "next/link";
export default function Login(){
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [create,setCreate]=useState(false); const [error,setError]=useState(""); const router=useRouter();
 async function submit(e:React.FormEvent){e.preventDefault();setError("");try{if(create) await createUserWithEmailAndPassword(auth,email,password);else await signInWithEmailAndPassword(auth,email,password);router.push("/");}catch(err:any){setError(err.message || "Unable to sign in.");}}
 return <main className="auth-shell"><Link href="/" className="brand">CINEWAVE</Link><form className="panel auth-card" onSubmit={submit}><span className="eyebrow">WELCOME TO CINEWAVE</span><h1>{create?"Create your account":"Sign in"}</h1><p className="muted">Your seat for shared movie nights.</p><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" minLength={6} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>{error&&<p className="error">{error}</p>}<button className="button full">{create?"Create account":"Sign in"}</button><button type="button" className="text-button" onClick={()=>setCreate(!create)}>{create?"Already have an account? Sign in":"New here? Create an account"}</button></form></main>
}
