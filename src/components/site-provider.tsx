"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Category, SiteSettings } from "@/lib/types";

const defaults: SiteSettings = {
  siteName: "CineWave", tagline: "Stories are better together.",
  accent: "#9b8cff", background: "#090a12", textColor: "#f5f4ff",
  heroTitle: "Your next movie night starts here.",
  heroSubtitle: "Stream together, talk together, make every moment a shared experience."
};
const Ctx = createContext<{settings: SiteSettings; categories: Category[]}>({settings: defaults, categories: []});
export const useSite = () => useContext(Ctx);
export function SiteProvider({children}:{children:React.ReactNode}) {
  const [settings,setSettings] = useState(defaults);
  const [categories,setCategories] = useState<Category[]>([]);
  useEffect(() => {
    const a = onSnapshot(doc(db,"site","settings"), s => { if(s.exists()) setSettings({...defaults,...s.data()} as SiteSettings); });
    const b = onSnapshot(collection(db,"categories"), s => setCategories(s.docs.map(d=>({id:d.id,...d.data()} as Category)).sort((x,y)=>x.order-y.order)));
    return () => {a();b();};
  },[]);
  return <Ctx.Provider value={{settings,categories}}>{children}</Ctx.Provider>;
}
