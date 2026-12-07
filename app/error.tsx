"use client";
export default function ErrorPage({reset}:{reset:()=>void}) {return <div className="shell missing-page empty-state" role="alert"><h2>This page couldn’t load.</h2><p>Try again in a moment.</p><button className="btn btn-dark" onClick={reset}>Try again</button></div>;}
