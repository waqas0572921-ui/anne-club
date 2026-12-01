import type { Metadata } from "next";
import "./globals.css";
import { SiteProvider } from "@/components/site-provider";
export const metadata: Metadata = {
  title: "CineWave — Watch Together",
  description: "A private watch party experience."
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body><SiteProvider>{children}</SiteProvider></body></html>;
}
