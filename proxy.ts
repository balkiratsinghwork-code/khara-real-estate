import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({request});
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !request.cookies.getAll().some(({name})=>name.startsWith("sb-") && name.includes("auth-token"))) return response;
  const client = createServerClient(url,key,{
    cookies:{
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        items.forEach(({name,value}) => request.cookies.set(name,value));
        response = NextResponse.next({request});
        items.forEach(({name,value,options}) => response.cookies.set(name,value,{...options,httpOnly:true,secure:process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") || options.secure}));
      },
    },
  });
  await client.auth.getUser();
  return response;
}
export const config = {matcher:["/((?!_next/static|_next/image|images/|fonts/|mark.svg|favicon.ico).*)"]};
