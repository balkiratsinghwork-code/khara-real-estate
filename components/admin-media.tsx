"use client";
import { useRef, useState } from "react";
import { UploadCloud, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Artwork } from "./ui";
type Uploaded={url:string;name:string;alt:string;id:string};
export function UploadMedia({onUpload,standalone=false}:{onUpload?:(items:Uploaded[])=>void;standalone?:boolean}) {
  const input=useRef<HTMLInputElement>(null);
  const [pending,setPending]=useState(false);
  const [message,setMessage]=useState("");
  const [bad,setBad]=useState(false);
  const [alt,setAlt]=useState("");
  const [publish,setPublish]=useState(false);
  const router=useRouter();
  async function upload(files:FileList|File[]) {
    if(pending||!files.length)return;
    setPending(true);setMessage("");setBad(false);
    const good:Uploaded[]=[];
    const problems:string[]=[];
    for(const file of Array.from(files).slice(0,20)){
      const data=new FormData();
      data.set("file",file);data.set("alt",alt);if(publish)data.set("public","on");
      try{
        const response=await fetch("/api/admin/media",{method:"POST",body:data});
        const result=await response.json();
        if(!response.ok)throw new Error(result.error);
        good.push(result);
      }catch(error){problems.push(`${file.name}: ${error instanceof Error?error.message:"Upload failed"}`);}
    }
    if(good.length){onUpload?.(good);if(standalone)router.refresh();}
    setBad(Boolean(problems.length));setMessage(problems.join(" · ")||`${good.length} ${good.length===1?"file":"files"} uploaded.`);
    setPending(false);
    if(input.current)input.current.value="";
  }
  return <div className="media-upload"><div className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void upload(e.dataTransfer.files);}}>
    <UploadCloud size={24}/><p>Drop images or PDFs here</p><button type="button" disabled={pending} className="btn btn-outline" onClick={()=>input.current?.click()}>{pending?"Uploading…":"Choose files"}</button>
    <input type="file" ref={input} accept="image/jpeg,image/png,image/webp,application/pdf" multiple hidden onChange={e=>{if(e.target.files)void upload(e.target.files);}}/>
  </div>
  <div className="upload-options"><label>Alternative text<input value={alt} onChange={e=>setAlt(e.target.value)} placeholder="Describe the image" maxLength={160}/></label>{standalone&&<label className="check-label"><input type="checkbox" checked={publish} onChange={e=>setPublish(e.target.checked)}/> Explicitly public asset</label>}</div>
  {message&&<p role={bad?"alert":"status"} className={bad?"form-alert":"form-confirm"}>{message}</p>}</div>;
}
export function ImageFields({initial,library=[]}:{initial:string;library:{id:string;name:string;alt:string}[]}) {
  const [images,setImages]=useState(initial);
  const [pick,setPick]=useState("");
  const lines=images.split("\n").filter(Boolean);
  return <div className="full editor-media">
    <UploadMedia onUpload={items=>setImages(old=>[old,...items.filter(x=>!x.name.toLowerCase().endsWith(".pdf")).map(item=>item.url+" | "+item.alt)].filter(Boolean).join("\n"))}/>
    {library.length>0&&<div className="media-picker"><label>Choose from the media library<select value={pick} onChange={e=>setPick(e.target.value)}><option value="">Select an image</option>{library.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <button type="button" disabled={!pick} className="btn btn-outline" onClick={()=>{const found=library.find(x=>x.id===pick);if(found)setImages(old=>[old,`/api/media/${found.id} | ${found.alt}`].filter(Boolean).join("\n"));setPick("");}}>Add image</button></div>}
    <label>Property images <small>(one URL and alternative text per line, separated by |)</small><textarea name="images" value={images} onChange={event=>setImages(event.target.value)} rows={4}/></label>
    {lines.length>0&&<div className="editor-image-list">{lines.map((line,i)=>{
      const [url,alt]=line.split("|").map(x=>x.trim());
      if(!/^\/(images\/|api\/media\/)/.test(url)&&!url.startsWith("https://"))return null;
      return <div key={i} className="editor-image"><div className="editor-image-preview"><Artwork media={{url,alt:alt||""}} sizes="105px"/></div><span>{i===0?"Cover":i+1}</span>
        {i>0&&<button className="text-button" type="button" onClick={()=>setImages([lines[i],...lines.filter((_,index)=>index!==i)].join("\n"))}>Make cover</button>}
        <button className="icon-link" type="button" aria-label={`Remove image ${i+1}`} onClick={()=>setImages(lines.filter((_,index)=>index!==i).join("\n"))}><X size={14}/></button>
      </div>;
    })}</div>}
  </div>;
}
