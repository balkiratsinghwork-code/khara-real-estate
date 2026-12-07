import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  metadataBase:new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title:{default:"Khara Real Estate | Exceptional Properties",template:"%s | Khara Real Estate"},
  description:"Discover exceptional homes, premium spaces and investment opportunities across Punjab and beyond.",
  icons:{icon:"/mark.svg"},
  openGraph:{images:["/images/hero.webp"],siteName:"Khara Real Estate",type:"website"},
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
