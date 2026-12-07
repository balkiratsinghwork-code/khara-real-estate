import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it } from "vitest";

const {NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_ANON_KEY:anonKey,SUPABASE_SERVICE_ROLE_KEY:serviceKey}=process.env;
if(!url||!anonKey||!serviceKey||!["localhost","127.0.0.1","[::1]"].includes(new URL(url).hostname)) {
  throw new Error("Run integration checks on an isolated local Supabase stack.");
}
const auth={persistSession:false,autoRefreshToken:false};
const db=createClient(url,serviceKey,{auth});
const publicDb=createClient(url,anonKey,{auth});
const email=`db-${crypto.randomUUID()}@khara.test`;
const baseLead={
  key:crypto.randomUUID(),name:"Integration Fixture",email,phone:"+91 90000 00000",kind:"contact",
  category:"General Inquiry",subject:"Database check",message:"Durable lead check for an isolated test database.",
};
let leadId="";
let listingId="";
afterAll(async()=>{
  if(leadId){
    await db.from("email_outbox").delete().eq("lead_id",leadId);
    await db.from("leads").delete().eq("id",leadId);
  }
  if(listingId)await db.from("properties").delete().eq("id",listingId);
});

describe("actual Postgres policies and transaction behavior",()=>{
  it("creates a stable lead reference and two email jobs under concurrent requests",async()=>{
    const submit=()=>db.rpc("submit_lead",{p_data:baseLead,p_owner:null,p_brand:"Khara Real Estate",p_origin:"http://localhost:3000"}).single();
    const [first,second]=await Promise.all([submit(),submit()]);
    expect(first.error).toBeNull();
    expect(second.error).toBeNull();
    const record=first.data as {lead_id:string;reference:string};
    leadId=record.lead_id;
    expect(first.data).toEqual(second.data);
    expect(record.reference).toMatch(/^KRE-MSG-\d{6,}$/);
    const [delivery,consent]=await Promise.all([db.from("email_outbox").select("variant").eq("lead_id",leadId),db.from("consents").select("policy").eq("lead_id",leadId)]);
    expect(delivery.data?.map(x=>x.variant).sort()).toEqual(["acknowledgement","owner"]);
    expect(consent.data).toEqual([{policy:"privacy-v1"}]);
    const claims=await Promise.all([db.rpc("claim_email",{p_lead:leadId,p_limit:10}),db.rpc("claim_email",{p_lead:leadId,p_limit:10})]);
    expect(claims.map(x=>x.error)).toEqual([null,null]);
    const jobs=claims.flatMap(x=>x.data??[]);
    expect(new Set(jobs.map(x=>x.id)).size).toBe(2);
    expect(jobs).toHaveLength(2);
    for(const job of jobs){
      const response=await db.rpc("finish_email",{p_id:job.id,p_attempt:job.attempts,p_status:"failed",p_provider:null,p_failure:"Simulated transport failure",p_retry:60});
      expect(response.error).toBeNull();
    }
    expect((await db.from("leads").select("reference").eq("id",leadId).single()).data?.reference).toBe(record.reference);
    const statuses=await db.from("email_outbox").select("status").eq("lead_id",leadId);
    expect(statuses.data?.map(x=>x.status)).toEqual(["failed","failed"]);
  });
  it("filters published searchable inventory and protects hidden addresses",async()=>{
    const slug="db-fixture-"+crypto.randomUUID().slice(0,8);
    const values={slug,title:"Integration Magnolia Villa",summary:"Local database test",description:"Integration test fixture.",
      category:"luxury-villas",location:"ludhiana",city:"Ludhiana",state:"Punjab",locality:"South City",listing_type:"buy",
      sector:"residential",price:25000000,area:1250,area_unit:"sq ft",area_sqft:1250,furnishing:"",construction:"",facing:"",
      ownership:"",registration:"",availability:"Available",publication:"draft",verified:false,featured:false,negotiable:false,amenities:[],images:[],details:{}};
    const saved=await db.rpc("save_property",{p_id:null,p_values:values,p_address:{address:"Private fixture address",postal_code:"100000",visible:false}});
    expect(saved.error).toBeNull();
    listingId=saved.data as string;
    expect((await publicDb.from("properties").select("id").eq("id",listingId)).data).toEqual([]);
    expect((await db.from("properties").update({publication:"published"}).eq("id",listingId)).error).toBeNull();
    const result=await publicDb.from("properties").select("id").textSearch("search_document","Magnolia",{type:"plain",config:"simple"}).gte("price",20000000).eq("location","ludhiana");
    expect(result.data).toContainEqual({id:listingId});
    expect((await publicDb.from("property_addresses").select("address").eq("property_id",listingId)).data).toEqual([]);
    expect((await publicDb.from("properties").update({price:1}).eq("id",listingId)).error).toBeTruthy();
  });
});
