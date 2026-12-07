import Link from "next/link";
import { ArrowLeft, ArrowRight, Grid2X2, List, Map, Search, X } from "lucide-react";
import { amenities, availability, listingPlace } from "@/lib/domain";
import type { Category, Location } from "@/lib/domain";
import { catalog, getCategories, getLocations, pageSize, param, queryString } from "@/lib/data";
import type { Params } from "@/lib/data";
import { Breadcrumb, EmptyState, PageIntro } from "./ui";
import { PropertyCard } from "./property-card";
import { CatalogMap, MobileFilters } from "./catalog-controls";

const sorts=[["recommended","Recommended"],["recent","Recently added"],["price-asc","Price: low to high"],["price-desc","Price: high to low"],["largest","Largest properties"],["popular","Most viewed"]];
const filterLabels:Record<string,string>={q:"Search",type:"Listing",sector:"Sector",category:"Type",location:"City",state:"State",locality:"Locality",minPrice:"Min. price",maxPrice:"Max. price",minArea:"Min. area",maxArea:"Max. area",beds:"Bedrooms",baths:"Bathrooms",parking:"Parking",furnishing:"Furnishing",construction:"Construction",amenity:"Amenity",availability:"Availability",verified:"Verified"};
function Filters({params,categories,locations,path,fixed}:{params:Params;categories:Category[];locations:Location[];path:string;fixed:Params}) {
  const selects:[string,[string,string][]][] = [
    ["type",[["buy","Buy"],["rent","Rent"]]],["sector",[["residential","Residential"],["commercial","Commercial"]]],
    ["category",categories.map(c=>[c.slug,c.name])],["location",locations.map(l=>[l.slug,l.name])],
    ["state",[...new Set(locations.map(l=>l.state))].map(s=>[s,s])],
    ["furnishing",["Furnished","Semi-Furnished","Unfurnished"].map(x=>[x,x])],
    ["construction",["Ready to Move","Under Construction","New Launch"].map(x=>[x,x])],
    ["amenity",amenities.map(x=>[x,x])],["availability",availability.map(x=>[x,x])],["verified",[["true","Verified listings"]]],
  ];
  return <form action={path} className="filter-form">
    {["sort","view"].map(k=>param(params,k)&&<input key={k} type="hidden" name={k} value={param(params,k)}/>)}
    <label>Keyword<div className="search-input"><Search size={16}/><input name="q" placeholder="Property or locality" defaultValue={param(params,"q")}/></div></label>
    {selects.slice(0,5).filter(([key])=>!fixed[key]).map(([key,options])=><label key={key}>{filterLabels[key]}<select name={key} aria-label={filterLabels[key]} defaultValue={param(params,key)}><option value="">Any</option>{options.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>)}
    <label>Locality<input name="locality" placeholder="Any locality" defaultValue={param(params,"locality")}/></label>
    <fieldset><legend>Budget (₹)</legend><div className="range-fields">{["minPrice","maxPrice"].map(k=><input aria-label={filterLabels[k]} key={k} name={k} type="number" min="0" defaultValue={param(params,k)} placeholder={k.startsWith("min")?"Min":"Max"}/>)}</div></fieldset>
    <fieldset><legend>Area (sq ft)</legend><div className="range-fields">{["minArea","maxArea"].map(k=><input aria-label={filterLabels[k]} key={k} name={k} type="number" min="0" defaultValue={param(params,k)} placeholder={k.startsWith("min")?"Min":"Max"}/>)}</div></fieldset>
    {["beds","baths","parking"].map(k=><label key={k}>{filterLabels[k]}<select name={k} aria-label={filterLabels[k]} defaultValue={param(params,k)}><option value="">Any</option>{[1,2,3,4,5].map(n=><option value={n} key={n}>{n}+</option>)}</select></label>)}
    {selects.slice(5).map(([key,options])=><label key={key}>{filterLabels[key]}<select name={key} aria-label={filterLabels[key]} defaultValue={param(params,key)}><option value="">Any</option>{options.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label>)}
    <button type="submit" className="btn btn-dark">Apply Filters <ArrowRight size={16}/></button>
    <Link className="filter-clear" href={path}>Clear all</Link>
  </form>;
}
export async function Catalog({params, fixed={},path="/properties",title="Find your next address.",description="Explore exceptional homes, land and commercial spaces across Punjab and beyond."}:{params:Params;fixed?:Params;path?:string;title?:string;description?:string}) {
  const values={...params,...fixed};
  const [result,locations,categories]=await Promise.all([catalog(values),getLocations(),getCategories()]);
  const {properties,total,page}=result;
  const mapEnabled=Boolean(process.env.NEXT_PUBLIC_MAPS_API_KEY);
  const view=param(values,"view");
  const selected=Object.keys(filterLabels).filter(key=>!fixed[key]&&param(values,key));
  const last=Math.ceil(total/pageSize);
  const filters=<Filters params={values} locations={locations} categories={categories} path={path} fixed={fixed}/>;
  const activeValue=(key:string)=>{
    const value=param(values,key);
    if(key==="category")return categories.find(c=>c.slug===value)?.name??value;
    if(key==="location")return locations.find(l=>l.slug===value)?.name??value;
    return key==="verified"?"Yes":value;
  };
  return <>
    <PageIntro label="The property portfolio" title={title} description={description}><Breadcrumb items={[{label:path==="/properties"?"Properties":title,href:undefined}]}/></PageIntro>
    <div id="catalog-search" className="shell catalog-layout">
      <aside className="desktop-filters"><h2>Filters</h2>{filters}</aside>
      <section className="catalog-results" aria-label="Property results">
        <div className="catalog-toolbar">
          <p><strong>{total}</strong> {total===1?"property":"properties"}</p>
          <div><MobileFilters>{filters}</MobileFilters>
            <form className="sort-form" action={path}>{Object.keys(params).filter(k=>k!=="sort"&&k!=="page").map(k=><input key={k} type="hidden" name={k} value={param(params,k)}/>)}
              <label><span>Sort by</span><select name="sort" aria-label="Sort properties" defaultValue={param(values,"sort")||"recommended"}>{sorts.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><button className="icon-link" aria-label="Apply sorting" title="Apply sorting"><ArrowRight size={16}/></button>
            </form>
            <div className="view-toggle">{([["grid",Grid2X2],["list",List],...(mapEnabled?[["map",Map]]:[])] as const).map(([value,Icon])=>{
              const ViewIcon=Icon as typeof Grid2X2;
              return <Link key={value as string} aria-label={`${value} view`} aria-current={(view||"grid")===value?"true":undefined} href={path+queryString(params,{view:value as string})}><ViewIcon size={16}/></Link>;
            })}</div>
          </div>
        </div>
        {selected.length>0&&<div className="filter-chips">{selected.map(key=><Link key={key} href={path+queryString(params,{[key]:null,page:null})} aria-label={`Remove ${filterLabels[key]} filter`}>{filterLabels[key]}: {activeValue(key)} <X size={13}/></Link>)}<Link href={path}>Clear all</Link></div>}
        {result.failed?<EmptyState title="Properties could not be loaded" href={path+queryString(params)} label="Try again">Please reload these results in a moment.</EmptyState>:
          properties.length===0?<EmptyState title="No matching properties" href={path} label="Reset filters">Try a different location or broaden your search.</EmptyState>:
          <>{view==="map"&&mapEnabled&&<CatalogMap apiKey={process.env.NEXT_PUBLIC_MAPS_API_KEY!} places={properties.map(p=>({title:p.title,location:p.details.lat!==undefined&&p.details.lng!==undefined?`${p.details.lat},${p.details.lng}`:listingPlace(p)}))}/>}
          <div className={`property-grid ${view==="list"?"list-view":""}`}>{properties.map(p=><PropertyCard key={p.id} property={p} category={categories.find(c=>c.slug===p.category)?.name}/>)}</div></>}
        {last>1&&<nav aria-label="Property pagination" className="pagination">
          {page>1&&<Link href={path+queryString(params,{page:String(page-1)})} aria-label="Previous page"><ArrowLeft size={17}/></Link>}
          <span>Page {page} of {last}</span>
          {page<last&&<Link href={path+queryString(params,{page:String(page+1)})} aria-label="Next page"><ArrowRight size={17}/></Link>}
        </nav>}
      </section>
    </div>
  </>;
}
