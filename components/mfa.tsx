"use client";
import Image from "next/image";
import { useState } from "react";
import { enrollMfa, removeMfa, verifyMfa } from "@/app/mfa-actions";
import type { MfaResult } from "@/app/mfa-actions";
import { ActionForm } from "./action-form";

export function MfaCode({factor,enrollment=false}:{factor:string;enrollment?:boolean}){
  return <ActionForm action={verifyMfa.bind(null,enrollment)} label={enrollment?"Enable authenticator":"Verify and sign in"} style={enrollment?"btn-dark":"btn-gold"} className="form-grid">
    <input type="hidden" name="factor" value={factor}/><label className="full">Authenticator code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>
  </ActionForm>;
}
export function MfaSettings({factors}:{factors:{id:string;name:string}[]}){
  const [enrollment,setEnrollment]=useState<MfaResult>({});
  const [busy,setBusy]=useState(false);
  return <div className="mfa-settings"><p>{factors.length?"A verified authenticator is required when signing in to administration.":"Add an authenticator app for a second sign-in factor."}</p>
    {factors.map(factor=><div className="admin-inline" key={factor.id}><span>{factor.name}</span><ActionForm action={removeMfa} label="Remove authenticator" style="btn-outline" confirm="Remove this sign-in factor?"><input name="factor" type="hidden" value={factor.id}/></ActionForm></div>)}
    {!factors.length&&(!enrollment.factor?<button className="btn btn-dark" disabled={busy} onClick={async()=>{setBusy(true);try{setEnrollment(await enrollMfa());}finally{setBusy(false);}}}>{busy?"Preparing…":"Set up authenticator"}</button>:
      <div className="mfa-enrollment"><p>Scan this QR code in your authenticator app, then enter the current code.</p>
        {enrollment.qr&&<Image src={enrollment.qr} width={155} height={155} unoptimized alt="Authenticator enrollment QR code"/>}
        <details><summary>Enter the setup key manually</summary><code>{enrollment.secret}</code></details><MfaCode factor={enrollment.factor} enrollment/></div>)}
    {enrollment.error&&<p className="form-alert" role="alert">{enrollment.error}</p>}
  </div>;
}
