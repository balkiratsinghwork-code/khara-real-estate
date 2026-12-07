"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { authenticate, googleSignIn } from "@/app/auth-actions";
export const authCopy={
  login:["Welcome back.","Sign in to manage your saved properties, inquiries and visits."],
  signup:["Create your account.","Save the places that feel right and keep track of your property inquiries."],
  forgot:["Reset your password.","Enter the email connected to your account."],
  reset:["Choose a new password.","Use a unique password with at least 10 characters."],
  admin:["Administration Portal","Sign in to manage the Khara Real Estate portfolio."],
} as const;
export function AuthForm({mode,next,error,google=false}:{mode:keyof typeof authCopy;next?:string;error?:string;google?:boolean}) {
  const [state,action,pending]=useActionState(authenticate.bind(null,mode),{});
  const [visible,setVisible]=useState(false);
  const [pass,setPass]=useState("");
  const [title,description]=authCopy[mode];
  const strength=Number(pass.length>=10)+Number(pass.length>=14)+Number(/[A-Z]/.test(pass)&&/[a-z]/.test(pass))+Number(/[0-9]/.test(pass))+Number(/[^\w]/.test(pass));
  const newPassword=mode==="reset"||mode==="signup";
  return <div className="auth-content"><h1>{title}</h1><p>{description}</p><form className="auth-form" action={action}>
    <input type="hidden" name="next" value={next??""}/>
    {mode==="signup"&&<label>Full name<input autoComplete="name" name="name" minLength={2} maxLength={120} required/></label>}
    {mode!=="reset"&&<label>{mode==="admin"?"Administrator email":"Email address"}<input autoComplete="email" name="email" type="email" maxLength={254} required/></label>}
    {mode==="signup"&&<label>Phone number <small>(optional)</small><input type="tel" name="phone" autoComplete="tel" maxLength={24}/></label>}
    {mode!=="forgot"&&<label>Password<div className="password-input"><input name="password" type={visible?"text":"password"} autoComplete={newPassword?"new-password":"current-password"} minLength={newPassword?10:undefined} maxLength={100} required onChange={e=>setPass(e.target.value)}/><button className="icon-link" type="button" aria-label={visible?"Hide password":"Show password"} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}
    {newPassword&&<><div className="password-strength"><meter min={0} max={5} value={strength} aria-label="Password strength"/><span>{pass?(strength<2?"Weak":strength<4?"Fair":"Strong"):"At least 10 characters"}</span></div><label>Confirm password<input type={visible?"text":"password"} name="confirm" required autoComplete="new-password" minLength={10} maxLength={100}/></label></>}
    {mode==="signup"&&<label className="check-label"><input name="terms" type="checkbox" required/><span>I accept the <Link href="/terms">terms and conditions</Link> and <Link href="/privacy-policy">privacy policy</Link>.</span></label>}
    {(state.error||error)&&<p role="alert" className="form-alert">{state.error||error}</p>}{state.success&&<p role="status" className="form-confirm">{state.success}</p>}
    {(mode==="login"||mode==="admin")&&<Link className="auth-secondary" href="/forgot-password">Forgot password?</Link>}
    <button className={`btn ${mode==="admin"?"btn-gold":"btn-dark"}`} disabled={pending} type="submit">{pending?"Please wait…":mode==="signup"?"Create Account":mode==="forgot"?"Send Reset Link":mode==="reset"?"Update Password":mode==="admin"?"Secure Login":"Sign In"}<ArrowRight size={16}/></button>
  </form>
  {mode==="login"&&google&&<form action={googleSignIn} className="oauth-form"><input name="next" type="hidden" value={next||""}/><button className="btn btn-outline" type="submit">Continue with Google</button></form>}
  {mode!=="admin"&&<p className="auth-switch">{mode==="login"?<>New to Khara? <Link href={`/signup${next?"?next="+encodeURIComponent(next):""}`}>Create an account</Link></>:<Link href={`/login${next?"?next="+encodeURIComponent(next):""}`}>Back to sign in</Link>}</p>}
  </div>;
}
