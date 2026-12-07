import { amenities, areaToSquareFeet, slugify } from "./domain.ts";
import type { Category, Location, Post, Property } from "./domain.ts";

export const pic = (name: string) => `/images/${name}.webp`;
const categoryPairs = [
  ["Luxury Villas","villa"],["Independent Houses","house"],["Apartments","penthouse"],["Penthouses","penthouse"],
  ["Residential Plots","land"],["Agricultural Land","land"],["Farmhouses","pool"],["Commercial Offices","commercial"],
  ["Shops and Showrooms","commercial"],["Industrial Properties","commercial"],
];
export const demoCategories: Category[] = categoryPairs.map(([name,image],position)=>({slug:slugify(name),name,image:pic(image),active:true,position}));
const cityRows = [
  ["Ludhiana","Punjab","villa"],["Chandigarh","Chandigarh","house"],["Mohali","Punjab","pool"],["Zirakpur","Punjab","penthouse"],
  ["Jalandhar","Punjab","house"],["Amritsar","Punjab","villa"],["Patiala","Punjab","land"],["New Delhi","Delhi","penthouse"],["Gurugram","Haryana","commercial"],
];
export const demoLocations: Location[] = cityRows.map(([name,state,image],position)=>({slug:slugify(name),name,state,image:pic(image),description:`Explore homes, land and business spaces in ${name}.`,active:true,position}));

const inventory: [string,number,number,string,number,number,number,string,boolean?][] = [
  ["The Grand Residence",0,0,"South City",48500000,5850,5,"hero"],
  ["Imperial Heights Penthouse",3,1,"Sector 9",39500000,4100,4,"penthouse"],
  ["Palm Grove Villa",0,2,"Aerocity",32500000,4850,4,"villa"],
  ["Signature Business Centre",7,0,"Ferozepur Road",24000000,2850,0,"commercial"],
  ["The Orchard Estate",6,4,"Kartarpur",27000000,6800,4,"pool"],
  ["Urban Heights Apartment",2,3,"VIP Road",11750000,1850,3,"penthouse"],
  ["The Cedar House",1,1,"Sector 35",43500000,3830,4,"house"],
  ["Parkside Residences",2,2,"Sector 82",15600000,2250,3,"penthouse"],
  ["Courtyard House",1,0,"Model Town",28500000,3200,4,"house"],
  ["Crescent Luxury Apartment",2,8,"Golf Course Road",190000,3100,4,"penthouse",true],
  ["The Pavilion Villa",0,5,"Ranjit Avenue",31500000,4200,4,"villa"],
  ["Greenfield Residential Plot",4,6,"Sirhind Road",6550000,2250,0,"land"],
  ["Poplar Ridge Farmland",5,6,"Nabha",18200000,4.25,0,"land"],
  ["North Point Offices",7,8,"Sector 44",162500,2850,0,"commercial",true],
  ["The Highline Penthouse",3,7,"Greater Kailash",78000000,5300,5,"penthouse"],
  ["Amber Lane House",1,4,"Model Town",17800000,2650,3,"house"],
  ["The Atelier Showroom",8,2,"Airport Road",125000,1660,0,"commercial",true],
  ["Gateway Industrial Site",9,0,"Focal Point",49200000,18500,0,"commercial"],
  ["Sundown Farm Retreat",6,5,"Ajnala Road",23500000,5800,3,"pool"],
  ["Meadowbrook Plot",4,3,"Patiala Road",9750000,2700,0,"land"],
  ["The Terrace Apartment",2,1,"Sector 21",72500,1780,3,"penthouse",true],
  ["The Willow Villa",0,7,"Chattarpur",62500000,7200,5,"villa"],
  ["South Avenue Showroom",8,5,"Lawrence Road",28750000,1800,0,"commercial"],
  ["Mosaic Business Suites",7,2,"IT City",99000,2200,0,"commercial",true],
];
type SeedProperty = Omit<Property,"id"|"reference"|"created_at"|"updated_at"|"views">;
export const demoProperties: SeedProperty[] = inventory.map(([title,cat,city,locality,price,area,beds,image,rent],index)=>{
  const category = demoCategories[cat];
  const location = demoLocations[city];
  const land = cat === 4 || cat === 5;
  const area_unit = cat === 5 ? "acres" : "sq ft";
  return {
    slug:slugify(title),title,category:category.slug,location:location.slug,city:location.name,state:location.state,locality,
    listing_type:rent?"rent":"buy",sector:cat>=7?"commercial":"residential",price,previous_price:null,maintenance:null,negotiable:index%3===0,
    summary:`${category.name.replace(/s$/,"")} in ${locality}, ${location.name}, with a considered layout and convenient local connections.`,
    description: land ?
      `A ${area} ${area_unit} parcel near ${locality} with an open outlook. Check road access, title, utilities and any land-use restrictions before deciding whether the site suits your plans.` :
      `Set in ${locality}, ${title} pairs carefully planned spaces with a contemporary material palette. The layout makes the most of natural light and connects the main rooms through a generous central area.\n\nExplore the surrounding neighbourhood and see the property in person to get a feel for how the space would work for you.`,
    area,area_unit,area_sqft:areaToSquareFeet(area,area_unit),carpet_area:null,bedrooms:beds||null,bathrooms:beds?beds+1:null,
    parking:land?null:2,floors:beds?2:null,furnishing:land?"":index%3===0?"Furnished":"Semi-Furnished",
    construction:land?"":"Ready to Move",facing:land?"":"East",ownership:"Freehold",registration:"",
    availability:index===11?"Under Offer":"Available",publication:"published",verified:false,featured:index<3,
    amenities:land?[]:cat>=7?["Covered parking","Lift","Security","Power backup"]:[amenities[index%3],...amenities.slice(3,6)],
    images:[{url:pic(image),alt:`${category.name} architectural illustration`},...(!land?[{url:pic(cat>=7?"commercial":image==="penthouse"?"house":"penthouse"),alt:"Illustrative property interiors"},{url:pic(cat>=7?"penthouse":"pool"),alt:"Illustrative property features"}]:[])],
    details:{neighborhood:`${locality} is part of ${location.name}. Ask our team about access, transport and the local services that matter to you.`},
    demo:true
  };
});
export const demoPosts: Post[] = [
  {title:"A considered guide to buying your first home",slug:"buying-your-first-home",category:"Property Buying Guides",image:pic("house"),summary:"The decisions and documents that deserve your attention before you make an offer.",body:"Start with the costs you can live with. Set a budget that includes legal fees, registration, furnishing and the upfront deposit.\n\nVisit the neighbourhood at different times. Pay attention to roads, noise, nearby services and how the light changes inside the home.\n\nAsk a qualified local professional to review the title and relevant approvals before signing or transferring money."},
  {title:"What makes a neighbourhood feel like home?",slug:"finding-the-right-neighbourhood",category:"Architecture",image:pic("pool"),summary:"Look beyond the floor plan to the rhythms, routes and spaces that shape daily life.",body:"Walk the nearest streets and map an ordinary weekday. Think about travel times, access to green space, local shops and the people you will see on a regular basis.\n\nMake time to look again after the first impression. The right neighbourhood often comes down to small practical things that matter every day."},
  {title:"Planning for a home loan in India",slug:"planning-a-home-loan",category:"Home Loans",image:pic("penthouse"),summary:"How to think about a down payment, loan term and a monthly payment you can sustain.",body:"Compare the total cost of borrowing as well as the monthly repayment. A longer term often reduces the monthly amount while increasing total interest.\n\nOur calculator provides an estimate. For actual rates, fees and eligibility, speak directly with prospective lenders."},
].map(post=>({...post,author:"Khara Editorial",seo_title:"",seo_description:"",publication:"published",demo:true,published_at:"2026-11-26T08:00:00Z"}));
