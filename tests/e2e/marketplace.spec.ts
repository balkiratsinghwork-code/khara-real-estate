import { createHmac } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const mailpit=process.env.TEST_MAIL_URL||"http://127.0.0.1:54324";
if (!supabaseUrl||!anon||!serviceKey||!["127.0.0.1","localhost","[::1]"].includes(new URL(supabaseUrl).hostname)) {
  throw new Error("Browser tests require an isolated, seeded local Supabase stack.");
}
const db=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false}});
const unique=crypto.randomUUID().replaceAll("-","").slice(0,9);
const guest=`guest-${unique}@khara.test`;
const contact=`contact-${unique}@khara.test`;
const customer=`customer-${unique}@khara.test`;
const adminGuest=`admin-guest-${unique}@khara.test`;
const adminContact=`admin-contact-${unique}@khara.test`;
const securityEmail=`security-${unique}@khara.test`;
const secondEmail=`second-${unique}@khara.test`;
const adminEmail=`admin-${unique}@khara.test`;
const password=`Kre!-${crypto.randomUUID()}`;
const home="/properties/the-grand-residence";
let customerId="";
let adminId="";
let propertyId="";
let securityId="";
let secondId="";
let draftId="";
let mediaId="";
const testSlug="qa-villa-"+unique;
async function signIn(page:Page,address:string,isAdmin=false) {
  await page.goto(isAdmin?"/admin/login":"/login");
  await page.getByLabel(isAdmin?"Administrator email":"Email address").fill(address);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:isAdmin?"Secure Login":"Sign In",exact:true}).click();
}
async function fillLead(page:Page,recipient:string,isContact=false) {
  const form=page.locator(".lead-form").last();
  await form.getByLabel("Full name").fill("Test Customer");
  await form.getByLabel("Email address").fill(recipient);
  await form.getByLabel("Phone number").fill("+91 90000 00000");
  if(isContact)await form.getByLabel("Subject").fill("Question about your portfolio");
  await form.getByLabel("Message",{exact:true}).fill("Please send additional details about this property.");
  await form.getByRole("checkbox").check();
  await form.getByRole("button",{name:isContact?"Send Message":"Send Inquiry",exact:true}).click();
  await expect(page.getByText("Request received",{exact:true})).toBeVisible();
}
async function submitFixture(page:Page,kind:"contact"|"inquiry",recipient:string) {
  const {data:listing}=await db.from("properties").select("id").eq("slug","the-grand-residence").single();
  const response=await page.request.post("/api/leads",{headers:{origin:"http://localhost:3000"},data:{
    kind,key:crypto.randomUUID(),property_id:listing?.id,name:"Isolated QA Fixture",email:recipient,phone:"+91 90000 00000",
    message:"Please send additional details about this property.",subject:"Question about your portfolio",
    category:kind==="contact"?"General Inquiry":"Interested in Buying",budget:"",method:"",preferred:"",website:"",consent:"on",
  }});
  expect(response.status()).toBe(201);
  return readRecord(recipient,kind);
}
function totp(secret:string) {
  const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits=[...secret.toUpperCase().replace(/=+$/,"")].map(c=>alphabet.indexOf(c).toString(2).padStart(5,"0")).join("");
  const key=Buffer.from((bits.match(/.{8}/g)||[]).map(byte=>parseInt(byte,2)));
  const counter=Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
  const digest=createHmac("sha1",key).update(counter).digest();
  const offset=digest[digest.length-1]&15;
  return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,"0");
}
async function readRecord(address:string,kind:string) {
  const {data,error}=await db.from("leads").select("id,reference,property_snapshot,user_id").eq("email",address).eq("kind",kind).single();
  expect(error).toBeNull();
  expect(data).toBeTruthy();
  return data!;
}
test.afterAll(async()=>{
  if(propertyId)await db.from("properties").delete().eq("id",propertyId);
  if(customerId)await db.auth.admin.deleteUser(customerId);
  if(adminId)await db.auth.admin.deleteUser(adminId);
  if(securityId)await db.auth.admin.deleteUser(securityId);
  if(secondId)await db.auth.admin.deleteUser(secondId);
  if(draftId)await db.from("properties").delete().eq("id",draftId);
  if(mediaId){
    const {data}=await db.from("media_library").select("path").eq("id",mediaId).maybeSingle();
    if(data&&!process.env.LOCAL_MEDIA_DIR)await db.storage.from("khara-media").remove([data.path]);
    await db.from("media_library").delete().eq("id",mediaId);
  }
  const {data}=await db.from("leads").select("id").in("email",[guest,contact,customer,adminGuest,adminContact,securityEmail,secondEmail]);
  if(data?.length){
    const ids=data.map(x=>x.id);
    await db.from("email_outbox").delete().in("lead_id",ids);
    await db.from("leads").delete().in("id",ids);
  }
});
test("customer verifies an email, browses, saves and sees their inquiry",async ({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toContainText("Exceptional Properties.");
  await page.locator(".quick-search").getByLabel("Location").selectOption("ludhiana");
  await page.getByRole("button",{name:"Search Properties"}).click();
  await expect(page).toHaveURL(/location=ludhiana/);
  await page.getByRole("link",{name:"The Grand Residence",exact:true}).click();
  await expect(page).toHaveURL(home);
  await page.getByRole("button",{name:"Save property",exact:true}).first().click();
  await page.goto(`/signup?next=${encodeURIComponent(home)}`);
  await page.getByLabel("Full name").fill("Test Customer");
  await page.getByLabel("Email address").fill(customer);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{name:"Create Account",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Check your email"})).toBeVisible();
  await expect.poll(async()=>{
    const response=await fetch(mailpit+"/api/v1/search?query="+encodeURIComponent("to:"+customer));
    const result=await response.json();
    return result.messages?.length||0;
  }).toBeGreaterThan(0);
  const search=await (await fetch(mailpit+"/api/v1/search?query="+encodeURIComponent("to:"+customer))).json();
  const message=await (await fetch(mailpit+"/api/v1/message/"+search.messages[0].ID)).json();
  const link=(message.HTML as string).match(/href="([^"]+\/auth\/v1\/verify[^"]+)"/)?.[1]?.replaceAll("&amp;","&");
  expect(link).toBeTruthy();
  await page.goto(link!);
  await expect(page).toHaveURL(home);
  const {data}=await db.auth.admin.listUsers();
  customerId=data.users.find(u=>u.email===customer)?.id||"";
  await expect.poll(async()=> (await db.from("wishlists").select("property_id").eq("user_id",customerId)).data?.length).toBe(1);
  await page.getByRole("button",{name:"I’m Interested",exact:true}).click();
  await fillLead(page,customer);
  const record=await readRecord(customer,"inquiry");
  expect(record.user_id).toBe(customerId);
  await page.goto("/account/inquiries");
  await expect(page.getByText(record.reference,{exact:false})).toBeVisible();
  await mkdir("work/qa",{recursive:true});
  await page.screenshot({path:"work/qa/customer-inquiries.png"});
  await page.goto("/account");
  await page.screenshot({path:"work/qa/customer-dashboard.png"});
});
test("guest inquiry is idempotent, visit persists, and email outbox survives unconfigured delivery",async({page})=>{
  await page.goto(home);
  await page.getByRole("button",{name:"I’m Interested",exact:true}).click();
  await fillLead(page,guest);
  const record=await readRecord(guest,"inquiry");
  expect(record.user_id).toBeNull();
  expect(record.property_snapshot.title).toBe("The Grand Residence");
  await expect.poll(async()=> (await db.from("email_outbox").select("status").eq("lead_id",record.id)).data?.map(x=>x.status).sort()).toEqual(["unconfigured","unconfigured"]);
  const request=await db.from("leads").select("request_key,property_id").eq("id",record.id).single();
  const repeat=await page.request.post("/api/leads",{headers:{origin:"http://localhost:3000"},data:{
    kind:"inquiry",key:request.data?.request_key,property_id:request.data?.property_id,name:"Test Customer",email:guest,phone:"+91 90000 00000",message:"Please send additional details about this property.",category:"Interested in Buying",budget:"",method:"",preferred:"",website:"",consent:"on"
  }});
  expect(repeat.status()).toBe(201);
  expect((await repeat.json()).reference).toBe(record.reference);
  await page.reload();
  await page.getByRole("button",{name:"Schedule a Visit",exact:true}).first().click();
  const form=page.getByRole("dialog");
  await form.getByLabel("Full name").fill("Test Customer");
  await form.getByLabel("Email address").fill(guest);
  await form.getByLabel("Phone number").fill("+91 90000 00000");
  const date=new Date(Date.now()+86400000*4).toISOString().slice(0,10);
  await form.getByLabel("Preferred date").fill(date);
  await form.getByLabel("Preferred time (IST)").fill("14:00");
  await form.getByRole("checkbox").check();
  await form.getByRole("button",{name:"Request a Visit"}).click();
  await expect(form.getByRole("heading",{name:"Visit requested"})).toBeVisible();
  expect((await readRecord(guest,"visit")).reference).toMatch(/^KRE-VIS-/);
});
test("contact form persists the message and creates owner and customer notifications",async({page})=>{
  await page.goto("/contact");
  await fillLead(page,contact,true);
  const record=await readRecord(contact,"contact");
  expect(record.reference).toMatch(/^KRE-MSG-/);
  const {data}=await db.from("email_outbox").select("variant").eq("lead_id",record.id);
  expect(data?.map(x=>x.variant).sort()).toEqual(["acknowledgement","owner"]);
});
test("administrator can create, upload, publish, update, read lead records and archive",async({page})=>{
  const adminLead=await submitFixture(page,"inquiry",adminGuest);
  const adminMessage=await submitFixture(page,"contact",adminContact);
  const auth=await db.auth.admin.createUser({email:adminEmail,password,email_confirm:true,user_metadata:{name:"Isolated Test Admin"}});
  expect(auth.error).toBeNull();
  adminId=auth.data.user!.id;
  expect((await db.from("user_roles").insert({user_id:adminId,role:"admin"})).error).toBeNull();
  await signIn(page,adminEmail,true);
  await expect(page.getByRole("heading",{name:"Portfolio overview"})).toBeVisible();
  await mkdir("work/qa",{recursive:true});
  await page.screenshot({path:"work/qa/administrator-dashboard.png"});
  await page.goto("/admin/properties/new");
  await page.getByLabel("Property title").fill("Quality Assurance Villa "+unique);
  await page.getByLabel("Detailed description").fill("A property created by an isolated browser test.");
  await page.getByLabel("Asking price").fill("12000000");
  await page.getByLabel("Total area").fill("2200");
  await page.getByLabel("URL slug").fill(testSlug);
  await page.locator("input[type=file]").setInputFiles("public/images/villa.webp");
  await expect(page.getByText("1 file uploaded.")).toBeVisible();
  mediaId=(await page.locator('textarea[name="images"]').inputValue()).match(/\/api\/media\/([a-f0-9-]+)/)?.[1]||"";
  await page.getByRole("button",{name:"Create property",exact:true}).click();
  await expect(page).toHaveURL(/\/admin\/properties\/.+\/edit/);
  const edit=page.url();
  propertyId=edit.split("/properties/")[1].split("/")[0];
  const draft=await page.request.get("/properties/"+testSlug);
  expect(draft.status()).toBe(404);
  await page.getByLabel("Publication status").selectOption("published");
  await page.getByRole("button",{name:"Save property",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Property saved."})).toBeVisible();
  await page.goto("/properties/"+testSlug);
  await expect(page.getByRole("heading",{level:1})).toHaveText("Quality Assurance Villa "+unique);
  const saved=await db.from("properties").select("images").eq("id",propertyId).single();
  expect((await page.request.get(saved.data?.images[0].url)).status()).toBe(200);
  await page.goto(edit);
  await page.getByLabel("Asking price").fill("15900000");
  await page.getByRole("button",{name:"Save property",exact:true}).click();
  await expect.poll(async()=> (await db.from("properties").select("price").eq("id",propertyId).single()).data?.price).toBe(15900000);
  await page.goto("/properties/"+testSlug);
  await expect(page.locator(".detail-aside")).toContainText("₹1.59 Cr");
  const lead=adminLead;
  await page.goto("/admin/inquiries?record="+lead.id);
  await page.getByLabel("Status",{exact:true}).selectOption("Contacted");
  await page.getByRole("button",{name:"Save status",exact:true}).click();
  await expect.poll(async()=> (await db.from("leads").select("status").eq("id",lead.id).single()).data?.status).toBe("Contacted");
  const message=adminMessage;
  await page.goto("/admin/messages?record="+message.id);
  await expect(page.getByRole("heading",{name:"Question about your portfolio"})).toBeVisible();
  await page.getByRole("button",{name:"Mark read",exact:true}).click();
  await expect.poll(async()=> (await db.from("leads").select("read_at").eq("id",message.id).single()).data?.read_at).toBeTruthy();
  await page.goto(edit);
  await page.getByLabel("Publication status").selectOption("archived");
  await page.getByRole("button",{name:"Save property",exact:true}).click();
  await expect.poll(async()=> (await page.request.get("/properties/"+testSlug)).status()).toBe(404);
  expect((await db.from("properties").select("publication").eq("id",propertyId).single()).data?.publication).toBe("archived");
});
test("protected pages, records, uploads and role assignment enforce ownership",async({page,request})=>{
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await request.get("/api/admin/export")).status()).toBe(403);
  expect((await request.post("/api/admin/media",{headers:{origin:"http://localhost:3000"}})).status()).toBe(403);
  expect((await request.post("/api/leads",{headers:{origin:"http://localhost:3000"},data:{kind:"contact"}})).status()).toBe(400);
  expect((await request.post("/api/leads",{headers:{origin:"https://other.test"},data:{}})).status()).toBe(403);
  const first=await db.auth.admin.createUser({email:securityEmail,password,email_confirm:true});
  const second=await db.auth.admin.createUser({email:secondEmail,password,email_confirm:true});
  securityId=first.data.user?.id||"";
  secondId=second.data.user?.id||"";
  expect(first.error).toBeNull();
  expect(second.error).toBeNull();
  await signIn(page,secondEmail);
  await expect(page).toHaveURL(/\/account$/);
  const secondLead=await submitFixture(page,"inquiry",secondEmail);
  const customerPage=await page.context().newPage();
  await customerPage.goto("/account");
  await customerPage.getByRole("button",{name:"Log out",exact:true}).click();
  await signIn(page,securityEmail);
  await expect(page).toHaveURL(/\/account$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect((await page.request.get("/api/admin/export")).status()).toBe(403);
  const userDb=createClient(supabaseUrl!,anon!,{auth:{persistSession:false}});
  expect((await userDb.auth.signInWithPassword({email:securityEmail,password})).error).toBeNull();
  const otherLead=await userDb.from("leads").select("id").eq("id",secondLead.id);
  expect(otherLead.data).toEqual([]);
  expect((await userDb.from("user_roles").insert({user_id:securityId,role:"owner"})).error).toBeTruthy();
  expect((await userDb.from("profiles").update({active:false}).eq("id",securityId)).error).toBeTruthy();
  const draftSlug="secured-draft-"+unique;
  const draft=await db.from("properties").insert({slug:draftSlug,title:"Private draft fixture",category:"luxury-villas",
    location:"ludhiana",city:"Ludhiana",state:"Punjab",listing_type:"buy",sector:"residential",price:1000000,area:1000,area_unit:"sq ft",publication:"draft"}).select("id").single();
  expect(draft.error).toBeNull();
  draftId=draft.data!.id;
  expect((await userDb.from("properties").select("id").eq("slug",draftSlug)).data).toEqual([]);
});
test("administrator MFA enrollment and sign-in challenge enforce the second factor",async ({page})=>{
  test.setTimeout(100000);
  const mfaEmail=`mfa-${unique}@khara.test`;
  const result=await db.auth.admin.createUser({email:mfaEmail,password,email_confirm:true,user_metadata:{name:"MFA Test Admin"}});
  expect(result.error).toBeNull();
  const id=result.data.user!.id;
  try {
    await db.from("user_roles").insert({user_id:id,role:"admin"});
    await signIn(page,mfaEmail,true);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/security");
    await page.getByRole("button",{name:"Set up authenticator",exact:true}).click();
    await page.getByText("Enter the setup key manually").click();
    const secret=await page.locator(".mfa-enrollment code").textContent();
    expect(secret).toBeTruthy();
    const firstCode=totp(secret!);
    await page.getByLabel("Authenticator code").fill(firstCode);
    await page.getByRole("button",{name:"Enable authenticator"}).click();
    await expect(page.getByText("A verified authenticator is required", {exact:false})).toBeVisible();
    await page.locator(".admin-profile summary").click();
    await page.getByRole("button",{name:"Log out",exact:true}).click();
    await signIn(page,mfaEmail,true);
    await expect(page).toHaveURL(/\/admin\/verify$/);
    expect((await page.request.get("/api/admin/export")).status()).toBe(403);
    await expect.poll(()=>totp(secret!),{timeout:34000,intervals:[500,1000,1500]}).not.toBe(firstCode);
    await page.getByLabel("Authenticator code").fill(totp(secret!));
    await page.getByRole("button",{name:"Verify and sign in"}).click();
    await expect(page).toHaveURL(/\/admin$/);
  } finally {
    await db.auth.admin.deleteUser(id);
  }
});
test("public layouts fit mobile, tablet and desktop",async({page})=>{
  test.setTimeout(150000);
  for(const width of [360,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    for(const route of ["/","/properties",home,"/contact","/login","/signup","/admin/login"]){
      const response=await page.goto(route);
      expect(response?.status(),route).toBe(200);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
      expect(overflow,`${route} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});

test("mobile filter drawer, comparison and gallery navigation remain interactive",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/properties");
  await page.getByRole("button",{name:"Filters",exact:true}).click();
  const filter=page.getByRole("dialog",{name:"Property filters"});
  await filter.getByLabel("City",{exact:true}).selectOption("ludhiana");
  await filter.getByRole("button",{name:"Apply Filters"}).click();
  await expect(page).toHaveURL(/location=ludhiana/);
  const listing=page.getByRole("article").filter({hasText:"The Grand Residence"});
  await listing.getByRole("button",{name:"Add to comparison"}).click();
  await page.getByRole("article").filter({hasText:"Courtyard House"}).getByRole("button",{name:"Add to comparison"}).click();
  await page.getByRole("link",{name:/Compare properties 2/}).click();
  await expect(page.getByRole("table")).toContainText("The Grand Residence");
  await page.getByRole("button",{name:"Remove Courtyard House"}).click();
  await expect(page.getByRole("table")).not.toContainText("Courtyard House");
  await page.goto(home);
  await page.getByRole("button",{name:"View gallery"}).click();
  const gallery=page.getByRole("dialog",{name:"The Grand Residence photo gallery"});
  await gallery.getByRole("button",{name:"Next gallery image"}).click();
  await expect(gallery.locator(".gallery-counter")).toHaveText("2 / 3");
});
