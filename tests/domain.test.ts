import { describe, expect, it } from "vitest";
import { areaLabel, areaToSquareFeet, csvCell, emi, isInquirable, leadRef, priceLabel, rupees, safeInternal, safeUrl, whatsappLink } from "../lib/domain";
import { emailTemplate } from "../lib/email-template";
import { leadSchema, propertySchema } from "../lib/validation";
const contact={kind:"contact",key:"89f27cec-ed42-4083-9130-bc18e8e48179",name:"Jas Singh",email:"Guest@Example.com",phone:"+91 99999 00000",consent:"on",website:"",subject:"Question about the portfolio",category:"General Inquiry",message:"Which neighbourhoods have independent houses?"};

describe("Indian real estate calculations",()=>{
  it("formats currency using Indian grouping and compact units",()=>{
    expect(rupees(1234567)).toBe("₹12,34,567");
    expect(priceLabel(48500000)).toBe("₹4.85 Cr");
    expect(priceLabel(185000)).toBe("₹1.85 L");
  });
  it("requires a local conversion for marla or kanal",()=>{
    expect(areaLabel(2400,"sq ft")).toBe("2,400 sq ft");
    expect(areaToSquareFeet(10,"sq yd")).toBe(90);
    expect(areaToSquareFeet(1,"marla")).toBeNull();
    expect(areaToSquareFeet(2,"kanal",5445)).toBe(10890);
  });
  it("calculates amortizing loans and handles zero-interest, invalid and zero values",()=>{
    const expected=emi(5000000,8.5,20);
    expect(expected.monthly).toBeCloseTo(43391.16,2);
    expect(expected.interest).toBeCloseTo(expected.monthly*240-5000000,4);
    expect(emi(120000,0,1)).toEqual({monthly:10000,interest:0,total:120000});
    for(const invalid of [emi(0,7,20),emi(10,-7,20),emi(10,7,NaN)])expect(invalid).toEqual({monthly:0,interest:0,total:0});
  });
});
describe("validation and safe presentation",()=>{
  it("accepts validated contact fields and rejects missing consent or honeypot",()=>{
    const validated=leadSchema.parse(contact);
    expect(validated.email).toBe("guest@example.com");
    expect(leadSchema.safeParse({...contact,consent:"off"}).success).toBe(false);
    expect(leadSchema.safeParse({...contact,website:"https://example.com"}).success).toBe(false);
  });
  it("keeps publication and availability independent",()=>{
    expect(propertySchema.shape.publication.safeParse("Available").success).toBe(false);
    expect(isInquirable({publication:"archived",availability:"Available"})).toBe(false);
    expect(isInquirable({publication:"published",availability:"Sold"})).toBe(false);
    expect(isInquirable({publication:"published",availability:"Under Offer"})).toBe(true);
  });
  it("formats stable references without truncating large sequences",()=>{
    expect(leadRef(7,"inquiry")).toBe("KRE-INQ-000007");
    expect(leadRef(1000002,"contact")).toBe("KRE-MSG-1000002");
  });
  it("encodes WhatsApp messages into a deep link",()=>{
    const encoded=whatsappLink("+91 98765 43210","Hello & welcome\nhttps://example.com/a");
    expect(new URL(encoded).pathname).toBe("/919876543210");
    expect(new URL(encoded).searchParams.get("text")).toBe("Hello & welcome\nhttps://example.com/a");
    expect(whatsappLink("","Hello")).toBe("");
  });
  it("validates redirects and content links",()=>{
    expect(safeInternal("/account/inquiries?show=all")).toBe("/account/inquiries?show=all");
    for(const unsafe of ["//outside.test","/\\outside.test","https://outside.test","javascript:alert(1)"])expect(safeInternal(unsafe)).toBe("/account");
    expect(safeUrl("https://example.com/path")).toBe(true);
    expect(safeUrl("data:text/html,<script>")).toBe(false);
  });
  it("escapes HTML in branded email and neutralizes CSV formula prefixes",()=>{
    const rendered=emailTemplate("Khara","<subject>","<script> & \"message\"");
    expect(rendered).toContain("&lt;subject&gt;");
    expect(rendered).toContain("&lt;script&gt; &amp; &quot;message&quot;");
    expect(csvCell("=SUM(1,2)")).toBe("\"'=SUM(1,2)\"");
  });
});
