export const areaUnits = ["sq ft","sq yd","sq m","acres","marla","kanal"] as const;
export const availability = ["Available","Under Offer","Sold","Rented","Unavailable"] as const;
export const publication = ["draft","published","archived"] as const;
export const inquiryTypes = ["Interested in Buying","Interested in Renting","Request More Information","Price Negotiation","Investment Inquiry","Schedule a Visit"] as const;
export const contactTypes = ["General Inquiry","Property Purchase","Property Rental","Commercial Property","Investment Opportunity","Sell My Property","Business Partnership","Other"] as const;
export const blogCategories = ["Property Buying Guides","Investment","Home Loans","Architecture","Interior Design","Commercial Real Estate","Property Market Insights"] as const;
export const inquiryStatuses = ["New","Under Review","Contacted","Follow-up Required","Visit Scheduled","Negotiation","Deal Completed","Closed","Archived"] as const;
export const visitStatuses = ["New","Confirmed","Rescheduled","Rejected","Cancelled","Completed","Cancellation Requested","Reschedule Requested","Archived"] as const;
export const contactStatuses = ["New","Under Review","Contacted","Closed","Archived"] as const;
export const amenities = ["Swimming pool","Landscaped garden","Covered parking","Private terrace","Security","Lift","Power backup","Gym","Clubhouse","EV charging"];

export type Media = { url: string; alt: string };
export type PropertyDetails = {
  neighborhood?: string; landmarks?: string; brochure?: string; floorPlan?: string; video?: string;
  tour?: string; map?: string; lat?: number; lng?: number; seoTitle?: string; seoDescription?: string;
};
export type Property = {
  id: string; reference: number; slug: string; title: string; summary: string; description: string;
  category: string; location: string; city: string; state: string; locality: string;
  listing_type: "buy" | "rent"; sector: "residential" | "commercial"; price: number; previous_price: number | null;
  maintenance: number | null; negotiable: boolean; area: number; area_unit: typeof areaUnits[number];
  area_sqft: number | null; carpet_area: number | null; bedrooms: number | null; bathrooms: number | null;
  parking: number | null; floors: number | null; furnishing: string; construction: string; facing: string;
  ownership: string; registration: string; availability: typeof availability[number]; publication: typeof publication[number];
  verified: boolean; featured: boolean; amenities: string[]; images: Media[]; details: PropertyDetails;
  demo: boolean; views: number; created_at: string; updated_at: string;
};
export type Category = {slug: string; name: string; image: string; active: boolean; position: number};
export type Location = Category & {state: string; description: string};
export type Post = {slug: string; title: string; summary: string; body: string; author: string; category: string; image: string; seo_title: string; seo_description: string; publication: typeof publication[number]; demo: boolean; published_at: string};
export type Testimonial = {id: string; name: string; quote: string; attribution: string; published: boolean; position: number};
export type Profile = {id: string; name: string; phone: string; avatar: string; notifications: boolean; active: boolean; deletion_requested: boolean; created_at: string};
export type LeadKind = "inquiry" | "contact" | "visit";
export type Lead = {
  id: string; kind: LeadKind; reference: string; user_id: string | null; property_id: string | null;
  property_snapshot: Partial<{title: string; price: number; slug: string; location: string; image: string; reference: string}>;
  name: string; email: string; phone: string; category: string; subject: string; message: string;
  details: Record<string, string | number>; status: string; read_at: string | null; created_at: string; updated_at: string;
};
export type Outbox = { id:string; lead_id:string|null; variant:string; recipient:string|null; subject:string; body:string; reply_to:string|null; status:string; attempts:number; provider_id:string|null; failure:string|null; created_at:string };
export type Settings = typeof defaultSettings;
export const defaultSettings = {
  name: "Khara Real Estate",
  tagline: "Exceptional Properties. Extraordinary Living.",
  logo: "", favicon: "", accent: "#C6A76D",
  email: "", phone: "", whatsapp: "", address: "", hours: "", map: "",
  instagram: "", facebook: "", linkedin: "",
  heroLabel: "DISCOVER A BETTER ADDRESS",
  heroHeadline: "Exceptional Properties.\nExtraordinary Living.",
  heroDescription: "Discover remarkable homes, premium spaces and exceptional investment opportunities with Khara Real Estate.",
  heroImages: "/images/hero.webp\n/images/penthouse.webp\n/images/villa.webp",
  heroPrimary: "Explore Properties",
  heroSecondary: "Speak to an Expert",
  featuredTitle: "Handpicked Properties.\nExceptional Opportunities.",
  categoriesTitle: "Find the Property That Fits Your Life.",
  locationsTitle: "Find your place.",
  aboutTitle: "More Than Real Estate.\nBuilding Your Next Chapter.",
  aboutImage: "/images/house.webp",
  aboutBody: "A home shapes the way you live. We bring a considered, personal approach to finding exceptional property across Punjab and beyond.",
  aboutPageBody: "Khara Real Estate connects people with homes, land and commercial spaces across Punjab and North India. We start by understanding what matters to you, then help you consider each property, location and next step.\n\nOur portfolio brings together contemporary homes, investment opportunities and places to build something of your own.",
  contactTitle: "Let’s Find Your Next Address.",
  contactBody: "Tell us what you’re looking for. Whether you’re buying, renting or exploring an investment, we’d love to hear from you.",
  contactImage: "/images/house.webp",
  finalTitle: "Your Next Chapter Begins With Khara Real Estate.",
  finalImage: "/images/pool.webp",
  footerText: "Exceptional homes, premium spaces and considered real estate opportunities across Punjab and beyond.",
  stats: "", privacy: "We use the contact information you provide to respond to requests and operate your account. You can request account deletion from your account settings.",
  terms: "Property information is for general guidance. Confirm pricing, availability, documentation and applicable requirements before making a decision. A submission or visit request does not create a property transaction.",
};
const inr = new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export const rupees = (value: number) => inr.format(value);
export const priceLabel = (value: number) => value >= 1e7 ? `₹${compact.format(value / 1e7)} Cr` : value >= 1e5 ? `₹${compact.format(value / 1e5)} L` : rupees(value);
export const listedPrice = (p: Pick<Property,"price"|"listing_type">) => `${priceLabel(p.price)}${p.listing_type === "rent" ? " / mo" : ""}`;
export const areaLabel = (value: number, unit: Property["area_unit"]) => `${compact.format(value)} ${unit}`;
export const areaToSquareFeet = (area: number, unit: Property["area_unit"], localFactor?: number) => {
  const known = { "sq ft":1,"sq yd":9,"sq m":10.7639104, acres:43560, marla:localFactor, kanal:localFactor };
  const factor = known[unit];
  return factor && factor > 0 ? Math.round(area * factor * 100) / 100 : null;
};
export const propertyRef = (n: number) => `KRE-${String(n).padStart(5,"0")}`;
export const leadRef = (n: number, kind: LeadKind) => `KRE-${{inquiry:"INQ",contact:"MSG",visit:"VIS"}[kind]}-${String(n).padStart(6,"0")}`;
export const listingPlace = (p: Pick<Property,"city"|"locality">) => [p.locality,p.city].filter(Boolean).join(", ");
export const cover = (p: Pick<Property,"images"|"title">): Media => p.images[0] ?? {url:"/images/villa.webp",alt:p.title};
export const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
export const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export const dayLabel = (value: string) => new Intl.DateTimeFormat("en-IN",{ dateStyle:"medium",timeZone:"Asia/Kolkata" }).format(new Date(value));
export const indiaToday = () => new Intl.DateTimeFormat("en-CA",{dateStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date());
export const digits = (value: string) => value.replace(/\D/g,"");
export const whatsappLink = (phone: string, message: string) => digits(phone).length >= 8 ? `https://wa.me/${digits(phone)}?text=${encodeURIComponent(message)}` : "";
export const safeInternal = (value: string | null, fallback="/account") => {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f]/.test(value)) return fallback;
  try {
    const parsed = new URL(value, "https://khara.invalid");
    return parsed.origin === "https://khara.invalid" ? parsed.pathname+parsed.search+parsed.hash : fallback;
  } catch { return fallback; }
};
export const safeUrl = (value: string) => {
  if (!value) return true;
  if (value.startsWith("/")) return safeInternal(value,"") !== "";
  try { const parsed = new URL(value); return parsed.protocol === "https:" && !parsed.username && !parsed.password; } catch { return false; }
};
export const isInquirable = (property: Pick<Property,"publication"|"availability">) => property.publication === "published" && ["Available","Under Offer"].includes(property.availability);
export function emi(principal: number, annualRate: number, years: number) {
  const months = Math.round(years * 12);
  if (![principal,annualRate,months].every(Number.isFinite) || principal <= 0 || months <= 0 || annualRate < 0) return {monthly:0,interest:0,total:0};
  const rate = annualRate / 1200;
  const monthly = rate === 0 ? principal / months : principal * rate / -Math.expm1(-months * Math.log1p(rate));
  const total = monthly * months;
  return {monthly,interest:Math.max(0,total-principal),total};
}
export function csvCell(value: unknown) {
  const s = String(value ?? "");
  return '"' + (/^[\s]*[=+\-@\t\r\n]/.test(s) ? "'" : "") + s.replaceAll('"','""') + '"';
}
