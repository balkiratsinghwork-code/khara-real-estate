import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { service } from "./supabase";
import { safeUrl } from "./domain";
export const mediaBucket="khara-media";
export type MediaRecord={id:string;path:string;name:string;mime:string;size:number;alt:string;is_public:boolean;created_at:string};
const MAX_FILE=10*1024*1024;
export function mediaType(buffer:Uint8Array) {
  const content=Buffer.from(buffer);
  if(content[0]===255&&content[1]===216&&content[2]===255)return {mime:"image/jpeg",ext:"jpg"};
  if(content.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {mime:"image/png",ext:"png"};
  if(content.subarray(0,4).toString()==="RIFF"&&content.subarray(8,12).toString()==="WEBP")return {mime:"image/webp",ext:"webp"};
  if(content.subarray(0,5).toString()==="%PDF-")return {mime:"application/pdf",ext:"pdf"};
  return null;
}
const localDir=()=>process.env.DEMO_MODE==="true"&&process.env.NEXT_PUBLIC_SUPABASE_URL&&["127.0.0.1","localhost"].includes(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname)?process.env.LOCAL_MEDIA_DIR:null;
export async function storeMedia(file:File,alt:string,isPublic:boolean) {
  if(!file.size||file.size>MAX_FILE)throw new Error("Files must be smaller than 10 MB.");
  const buffer=new Uint8Array(await file.arrayBuffer());
  const type=mediaType(buffer);
  if(!type||type.mime!==file.type)throw new Error("Choose a valid JPEG, PNG, WebP or PDF file.");
  const db=service();
  const path=crypto.randomUUID()+"."+type.ext;
  const directory=localDir();
  if(directory){
    await mkdir(directory,{recursive:true});
    await writeFile(resolve(directory,path),buffer,{flag:"wx",mode:0o600});
  } else {
    const {error}=await db.storage.from(mediaBucket).upload(path,buffer,{contentType:type.mime,upsert:false});
    if(error)throw new Error("The object storage provider rejected the file.");
  }
  const {data,error}=await db.from("media_library").insert({path,name:file.name.slice(0,190),mime:type.mime,size:file.size,alt,is_public:isPublic}).select("*").single();
  if(error||!data){
    await removeMediaObject(path);
    throw new Error("Media metadata could not be saved.");
  }
  return {...data,url:`/api/media/${data.id}`} as MediaRecord&{url:string};
}
export async function removeMediaObject(path:string) {
  const directory=localDir();
  if(directory){
    try {await unlink(resolve(directory,path));} catch (error) {if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;}
    return;
  }
  const {error}=await service().storage.from(mediaBucket).remove([path]);
  if(error)throw new Error("The object storage provider could not remove this file.");
}
export async function mediaBody(file:MediaRecord) {
  const directory=localDir();
  if(directory)return new Blob([new Uint8Array(await readFile(resolve(directory,file.path)))],{type:file.mime});
  const {data,error}=await service().storage.from(mediaBucket).download(file.path);
  if(error)throw new Error("The stored file is unavailable.");
  return data;
}
export async function mediaReferenced(url:string,publishedOnly:boolean) {
  if(!safeUrl(url))return false;
  const db=service();
  const photos=db.from("properties").select("id",{head:true,count:"exact"}).contains("images",JSON.stringify([{url}]));
  const documents=db.from("properties").select("id",{head:true,count:"exact"}).or(`details->>floorPlan.eq.${url},details->>brochure.eq.${url}`);
  const posts=db.from("blog_posts").select("slug",{head:true,count:"exact"}).eq("image",url);
  if(publishedOnly){photos.eq("publication","published");documents.eq("publication","published");posts.eq("publication","published");}
  const [images,docs,articles,settings,locations,categories]=await Promise.all([photos,documents,posts,
    db.from("website_settings").select("value").eq("key","main").maybeSingle(),
    db.from("locations").select("slug",{head:true,count:"exact"}).eq("image",url).eq("active",true),
    db.from("categories").select("slug",{head:true,count:"exact"}).eq("image",url).eq("active",true),
  ]);
  if([images,docs,articles,settings,locations,categories].some(r=>r.error))throw new Error("Media references could not be verified.");
  return Boolean(images.count||docs.count||articles.count||locations.count||categories.count||JSON.stringify(settings.data?.value||{}).includes(url));
}
