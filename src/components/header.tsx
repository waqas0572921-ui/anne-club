"use client";
import Link from "next/link";
import { Clapperboard, Shield, LogIn } from "lucide-react";
import { useSite } from "./site-provider";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
export function Header() {
  const {settings} = useSite(); const [user,setUser] = useState<any>(null);
  useEffect(()=>onAuthStateChanged(auth,setUser),[]);
  return <header className="topbar">
    <Link href="/" className="brand"><span className="brand-icon"><Clapperboard size={19}/></span>{settings.siteName}</Link>
    <nav><Link href="/">Discover</Link><Link href="/watch-party">Watch Party</Link>{user?.admin && <Link href="/admin"><Shield size={15}/> Admin</Link>}</nav>
    <div className="nav-actions">{user ? <><span className="user-label">{user.displayName || user.email}</span><button className="button ghost small" onClick={()=>signOut(auth)}>Sign out</button></> : <Link className="button small" href="/login"><LogIn size={15}/> Sign in</Link>}</div>
  </header>;
}
