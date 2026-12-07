import type { CSSProperties } from "react";
import { getCategories, getLocations, getSettings } from "@/lib/data";
import { currentUser } from "@/lib/supabase";
import { Navigation } from "@/components/navigation";
import { SelectionProvider } from "@/components/selections";
import { Footer } from "@/components/footer";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const settings=await getSettings();
  return {icons:{icon:settings.favicon||"/mark.svg"}};
}
export default async function SiteLayout({children}:{children:React.ReactNode}) {
  const [settings,categories,locations,user] = await Promise.all([getSettings(),getCategories(),getLocations(),currentUser()]);
  const {data} = user?await user.db.from("wishlists").select("property_id").eq("user_id",user.id):{data:[]};
  const saved=(data??[]).map(item=>item.property_id as string);
  return <div className="site" style={{"--gold":settings.accent} as CSSProperties}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <SelectionProvider signedIn={Boolean(user)} serverSaved={saved}>
      <Navigation settings={settings} signedIn={Boolean(user)}/>
      <main id="main-content">{children}</main>
      <Footer settings={settings} categories={categories} locations={locations}/>
    </SelectionProvider>
  </div>;
}
