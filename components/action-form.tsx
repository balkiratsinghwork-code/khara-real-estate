"use client";
import { startTransition, useActionState } from "react";
import type { ReactNode } from "react";
import type { ActionResult } from "@/lib/validation";
export type FormAction = (_:ActionResult,form:FormData)=>Promise<ActionResult>;
export function ActionForm({action,children,label,style="btn-dark",className="",confirm}:{action:FormAction;children?:ReactNode;label:string;style?:string;className?:string;confirm?:string}) {
  const [state,submit,pending]=useActionState(action,{});
  return <form action={submit} className={className} onSubmit={e=>{
    e.preventDefault();
    if(pending||(confirm&&!window.confirm(confirm)))return;
    const form=new FormData(e.currentTarget,(e.nativeEvent as SubmitEvent).submitter);
    startTransition(()=>submit(form));
  }}>
    {children}
    {state.error&&<p className="form-alert full" role="alert">{state.error}</p>}{state.success&&<p className="form-confirm full" role="status">{state.success}</p>}
    <div className="full"><button className={`btn ${style}`} type="submit" disabled={pending}>{pending?"Saving…":label}</button></div>
  </form>;
}
