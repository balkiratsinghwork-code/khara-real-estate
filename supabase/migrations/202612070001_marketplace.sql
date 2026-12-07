create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '', phone text not null default '', avatar text not null default '',
  notifications boolean not null default true, active boolean not null default true,
  deletion_requested boolean not null default false, created_at timestamptz not null default now()
);
create table public.user_roles (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('owner','admin'))
);
create function public.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id,name,phone)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'name',''),120),left(coalesce(new.raw_user_meta_data->>'phone',''),30));
  return new;
end;
$$;
create trigger auth_create_profile after insert on auth.users for each row execute function public.create_profile();

create table public.categories (
  slug text primary key, name text not null, image text not null default '', active boolean not null default true, position int not null default 0
);
create table public.locations (
  slug text primary key, name text not null, state text not null, image text not null default '',
  description text not null default '', active boolean not null default true, position int not null default 0
);
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  reference bigint generated always as identity unique,
  slug text not null unique, title text not null,
  summary text not null default '', description text not null default '',
  category text not null references public.categories on update cascade,
  location text not null references public.locations on update cascade,
  city text not null, state text not null, locality text not null default '',
  listing_type text not null check (listing_type in ('buy','rent')),
  sector text not null check (sector in ('residential','commercial')),
  price numeric(16,2) not null check (price > 0), previous_price numeric(16,2), maintenance numeric(16,2),
  negotiable boolean not null default false,
  area numeric(12,2) not null check (area > 0),
  area_unit text not null check (area_unit in ('sq ft','sq yd','sq m','acres','marla','kanal')),
  area_sqft numeric(14,2), carpet_area numeric(12,2),
  bedrooms smallint, bathrooms smallint, parking smallint, floors smallint,
  furnishing text not null default '', construction text not null default '',
  facing text not null default '', ownership text not null default '', registration text not null default '',
  availability text not null default 'Available' check (availability in ('Available','Under Offer','Sold','Rented','Unavailable')),
  publication text not null default 'draft' check (publication in ('draft','published','archived')),
  verified boolean not null default false, featured boolean not null default false,
  amenities text[] not null default '{}', images jsonb not null default '[]',
  details jsonb not null default '{}', demo boolean not null default false,
  views bigint not null default 0,
  search_document tsvector generated always as (to_tsvector('simple',title || ' ' || city || ' ' || locality || ' ' || summary)) stored,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.property_addresses (
  property_id uuid primary key references public.properties on delete cascade,
  address text not null default '', postal_code text not null default '', visible boolean not null default false
);
create index property_search on public.properties using gin(search_document);
create index property_amenities on public.properties using gin(amenities);
create index property_public_filters on public.properties(publication, listing_type, sector, location, category, price);
create index property_published_newest on public.properties(created_at desc, id) where publication='published';

create table public.wishlists (
  user_id uuid not null references public.profiles on delete cascade,
  property_id uuid not null references public.properties on delete cascade,
  created_at timestamptz not null default now(), primary key (user_id, property_id)
);
create table public.recently_viewed (
  user_id uuid not null references public.profiles on delete cascade,
  property_id uuid not null references public.properties on delete cascade,
  viewed_at timestamptz not null default now(), primary key (user_id, property_id)
);
create table public.property_view_events (
  id bigint generated always as identity primary key,
  property_id uuid not null references public.properties on delete cascade,
  viewed_at timestamptz not null default now()
);
create index property_view_recent on public.property_view_events(property_id, viewed_at desc);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  kind text not null check (kind in ('inquiry','contact','visit')),
  reference text unique,
  user_id uuid references public.profiles on delete set null,
  property_id uuid references public.properties on delete restrict,
  property_snapshot jsonb not null default '{}',
  name text not null, email text not null, phone text not null,
  category text not null, subject text not null default '', message text not null default '',
  details jsonb not null default '{}',
  status text not null default 'New' check (status in ('New','Under Review','Contacted','Follow-up Required','Visit Scheduled','Negotiation','Deal Completed','Closed','Archived','Confirmed','Rescheduled','Rejected','Cancelled','Completed','Cancellation Requested','Reschedule Requested')),
  read_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  request_key uuid not null unique
);
create index lead_customer on public.leads(user_id,kind,created_at desc);
create index lead_admin on public.leads(kind,status,created_at desc);
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null,
  lead_id uuid references public.leads on delete cascade,
  policy text not null, accepted_at timestamptz not null default now()
);
create table public.internal_notes (
  id uuid primary key default gen_random_uuid(), lead_id uuid not null references public.leads on delete cascade,
  author_id uuid references public.profiles on delete set null, body text not null, created_at timestamptz not null default now()
);
create table public.email_outbox (
  id uuid primary key default gen_random_uuid(), lead_id uuid references public.leads on delete set null,
  variant text not null, recipient text, subject text not null, body text not null, reply_to text,
  status text not null default 'pending' check(status in ('pending','processing','sent','failed','unconfigured')),
  attempts int not null default 0, provider_id text, failure text, next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index outbox_pending on public.email_outbox(status,next_attempt_at);
create index outbox_lead on public.email_outbox(lead_id);
create table public.email_delivery_logs (
  id bigint generated always as identity primary key, email_id uuid not null references public.email_outbox on delete cascade,
  status text not null, provider_id text, failure text, created_at timestamptz not null default now()
);
create table public.admin_audit_logs (
  id bigint generated always as identity primary key, actor_id uuid references public.profiles on delete set null,
  action text not null, target text, created_at timestamptz not null default now()
);
create table public.rate_limits (
  scope text not null, identity text not null, started_at timestamptz not null, hits int not null,
  primary key (scope,identity)
);
create table public.website_settings (
  key text primary key, value jsonb not null default '{}'
);
create table public.private_settings (
  key text primary key, value jsonb not null default '{}'
);
create table public.testimonials (
  id uuid primary key default gen_random_uuid(), name text not null, quote text not null,
  attribution text not null default '', published boolean not null default false, position int not null default 0
);
create table public.blog_posts (
  slug text primary key, title text not null, summary text not null, body text not null, author text not null,
  category text not null, image text not null default '', seo_title text not null default '',
  seo_description text not null default '', publication text not null default 'draft'
  check (publication in ('draft','published','archived')), demo boolean not null default false,
  published_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.media_library (
  id uuid primary key default gen_random_uuid(), path text not null unique, name text not null,
  mime text not null, size int not null, alt text not null default '', is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger property_updated before update of slug,title,summary,description,category,location,city,state,locality,
  listing_type,sector,price,previous_price,maintenance,negotiable,area,area_unit,area_sqft,carpet_area,bedrooms,bathrooms,
  parking,floors,furnishing,construction,facing,ownership,registration,availability,publication,verified,featured,amenities,images,details
  on public.properties for each row execute function public.touch_updated_at();
create trigger lead_updated before update on public.leads for each row execute function public.touch_updated_at();
create trigger email_updated before update on public.email_outbox for each row execute function public.touch_updated_at();
create trigger blog_updated before update on public.blog_posts for each row execute function public.touch_updated_at();

create function public.is_active_customer() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and active);
$$;
revoke all on function public.is_active_customer() from public, anon;
grant execute on function public.is_active_customer() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','categories','locations','properties','property_addresses','wishlists','recently_viewed','property_view_events','leads','consents','internal_notes','email_outbox','email_delivery_logs','admin_audit_logs','rate_limits','website_settings','private_settings','testimonials','blog_posts','media_library']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
  end loop;
end $$;

grant select on public.categories,public.locations,public.properties,public.property_addresses,public.website_settings,public.testimonials,public.blog_posts to anon,authenticated;
create policy published_inventory on public.properties for select to anon,authenticated using (publication='published');
create policy active_categories on public.categories for select to anon,authenticated using (active);
create policy active_locations on public.locations for select to anon,authenticated using (active);
create policy published_address on public.property_addresses for select to anon,authenticated using (visible and exists(select 1 from public.properties p where p.id=property_id and p.publication='published'));
create policy website_content on public.website_settings for select to anon,authenticated using (true);
create policy published_testimonials on public.testimonials for select to anon,authenticated using (published);
create policy published_posts on public.blog_posts for select to anon,authenticated using (publication='published');

grant select on public.profiles,public.leads,public.recently_viewed,public.wishlists to authenticated;
grant update(name,phone,avatar,notifications,deletion_requested) on public.profiles to authenticated;
grant insert,delete on public.wishlists to authenticated;
create policy own_profile on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy edit_profile on public.profiles for update to authenticated using (id=(select auth.uid()) and (select public.is_active_customer())) with check (id=(select auth.uid()));
create policy own_leads on public.leads for select to authenticated using (user_id=(select auth.uid()) and (select public.is_active_customer()));
create policy own_recent on public.recently_viewed for select to authenticated using (user_id=(select auth.uid()) and (select public.is_active_customer()));
create policy own_wishlist on public.wishlists for all to authenticated
  using (user_id=(select auth.uid()) and (select public.is_active_customer()))
  with check (user_id=(select auth.uid()) and (select public.is_active_customer()) and exists(select 1 from public.properties p where p.id=property_id));

create function public.take_rate_limit(p_scope text, p_identity text, p_limit int, p_seconds int)
returns boolean language plpgsql set search_path = '' as $$
declare count_now int;
begin
  insert into public.rate_limits values(p_scope,p_identity,now(),1)
  on conflict(scope,identity) do update set
    hits=case when public.rate_limits.started_at < now() - make_interval(secs=>p_seconds) then 1 else public.rate_limits.hits + 1 end,
    started_at=case when public.rate_limits.started_at < now() - make_interval(secs=>p_seconds) then now() else public.rate_limits.started_at end
  returning hits into count_now;
  return count_now <= p_limit;
end $$;

create function public.submit_lead(p_data jsonb, p_owner text, p_brand text, p_origin text)
returns table(lead_id uuid, reference text) language plpgsql set search_path = '' as $$
declare
  existing public.leads; listing public.properties; saved public.leads;
  p_key uuid := (p_data->>'key')::uuid;
  p_user uuid := (p_data->>'user_id')::uuid;
  p_kind text := p_data->>'kind';
  snapshot jsonb := '{}';
  prop_text text := '';
begin
  perform pg_advisory_xact_lock(hashtextextended(p_key::text,0));
  select l.* into existing from public.leads l where l.request_key=p_key;
  if found then
    if existing.email <> (p_data->>'email') or existing.kind <> p_kind or existing.user_id is distinct from p_user
    then raise exception 'Request key was already used'; end if;
    return query select existing.id,existing.reference;
    return;
  end if;
  if p_kind in ('inquiry','visit') then
    select p.* into listing from public.properties p where p.id=(p_data->>'property_id')::uuid
      and p.publication='published' and p.availability in ('Available','Under Offer') for share;
    if not found then raise exception 'Listing is unavailable'; end if;
    snapshot := jsonb_build_object('title',listing.title,'price',listing.price,'slug',listing.slug,
      'location',concat_ws(', ',nullif(listing.locality,''),listing.city),'reference','KRE-'||lpad(listing.reference::text,5,'0'),
      'image',listing.images->0->>'url');
    prop_text := concat(E'\n\nProperty: ',listing.title,E'\nProperty ID: ',listing.id,E'\nPrice (INR): ',
      listing.price,E'\nLocation: ',snapshot->>'location',E'\n',p_origin,'/properties/',listing.slug);
  end if;
  insert into public.leads(kind,user_id,property_id,property_snapshot,name,email,phone,category,subject,message,details,request_key)
    values(p_kind,p_user,listing.id,snapshot,p_data->>'name',p_data->>'email',p_data->>'phone',p_data->>'category',
      coalesce(p_data->>'subject',''),coalesce(p_data->>'message',''),coalesce(p_data->'details','{}'),p_key)
    returning * into saved;
  update public.leads l set reference='KRE-' || case p_kind when 'inquiry' then 'INQ' when 'visit' then 'VIS' else 'MSG' end
      || '-' || lpad(saved.number::text,greatest(6,length(saved.number::text)),'0')
    where l.id=saved.id returning l.* into saved;
  insert into public.consents(user_id,lead_id,policy) values(p_user,saved.id,'privacy-v1');
  insert into public.email_outbox(lead_id,variant,recipient,subject,body,reply_to) values
    (saved.id,'owner',p_owner,concat('New ',case p_kind when 'visit' then 'Visit Request' when 'inquiry' then 'Property Inquiry' else 'Contact Message' end,
      ' | ',p_brand,case when listing.id is not null then ' | '||listing.title else '' end),
      concat(saved.reference,E'\nSubmitted: ',saved.created_at,E'\nCustomer: ',saved.name,E'\nEmail: ',saved.email,E'\nPhone: ',saved.phone,
      E'\nCategory: ',saved.category,E'\nMessage: ',saved.message,E'\nDetails: ',saved.details,prop_text,E'\n\n',p_origin,
      '/admin/',case p_kind when 'inquiry' then 'inquiries' when 'visit' then 'visits' else 'messages' end,'?record=',saved.id),saved.email),
    (saved.id,'acknowledgement',saved.email,'Your request was received | '||p_brand,
      concat('Hello ',saved.name,E',\n\nThank you for getting in touch. Your reference is ',saved.reference,'. Our team will review your request.',
      case when p_kind='visit' then ' Your visit is awaiting confirmation.' else '' end,prop_text,E'\n\n',p_brand),null);
  return query select saved.id,saved.reference;
end $$;

create function public.claim_email(p_lead uuid default null, p_email uuid default null, p_limit int default 20)
returns setof public.email_outbox language sql set search_path = '' as $$
  update public.email_outbox e set status='processing',attempts=attempts+1
  where e.id in (
    select id from public.email_outbox
    where (p_lead is null or lead_id=p_lead) and (p_email is null or id=p_email)
      and ((status in ('pending','failed','unconfigured') and next_attempt_at <= now()) or (status='processing' and updated_at<now()-interval '10 min'))
      and attempts<6
    order by created_at limit greatest(1,least(p_limit,50)) for update skip locked
  ) returning e.*;
$$;

create function public.finish_email(p_id uuid,p_attempt int,p_status text,p_provider text,p_failure text,p_retry int)
returns void language plpgsql set search_path = '' as $$
begin
  update public.email_outbox set status=p_status,provider_id=p_provider,failure=p_failure,
    next_attempt_at=now()+make_interval(secs=>p_retry),attempts=case when p_status='unconfigured' then attempts-1 else attempts end
  where id=p_id and status='processing' and attempts=p_attempt;
  if found then
    insert into public.email_delivery_logs(email_id,status,provider_id,failure) values(p_id,p_status,p_provider,p_failure);
  end if;
end $$;

create function public.record_view(p_property uuid,p_user uuid)
returns void language plpgsql set search_path = '' as $$
begin
  update public.properties set views=views+1 where id=p_property and publication='published';
  if not found then return; end if;
  insert into public.property_view_events(property_id) values(p_property);
  if p_user is not null then
    insert into public.recently_viewed(user_id,property_id) values(p_user,p_property)
    on conflict(user_id,property_id) do update set viewed_at=now();
  end if;
end $$;

create function public.save_property(p_id uuid,p_values jsonb,p_address jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare p public.properties; saved_id uuid;
begin
  select * into p from jsonb_populate_record(null::public.properties,p_values);
  if p_id is null then
    insert into public.properties(slug,title,summary,description,category,location,city,state,locality,listing_type,sector,
      price,previous_price,maintenance,negotiable,area,area_unit,area_sqft,carpet_area,bedrooms,bathrooms,parking,floors,
      furnishing,construction,facing,ownership,registration,availability,publication,verified,featured,amenities,images,details,demo)
    values(p.slug,p.title,p.summary,p.description,p.category,p.location,p.city,p.state,p.locality,p.listing_type,p.sector,
      p.price,p.previous_price,p.maintenance,p.negotiable,p.area,p.area_unit,p.area_sqft,p.carpet_area,p.bedrooms,p.bathrooms,p.parking,p.floors,
      p.furnishing,p.construction,p.facing,p.ownership,p.registration,p.availability,p.publication,p.verified,p.featured,p.amenities,p.images,p.details,coalesce(p.demo,false))
    returning id into saved_id;
  else
    update public.properties set
      (slug,title,summary,description,category,location,city,state,locality,listing_type,sector,
      price,previous_price,maintenance,negotiable,area,area_unit,area_sqft,carpet_area,bedrooms,bathrooms,parking,floors,
      furnishing,construction,facing,ownership,registration,availability,publication,verified,featured,amenities,images,details)
      =(p.slug,p.title,p.summary,p.description,p.category,p.location,p.city,p.state,p.locality,p.listing_type,p.sector,
      p.price,p.previous_price,p.maintenance,p.negotiable,p.area,p.area_unit,p.area_sqft,p.carpet_area,p.bedrooms,p.bathrooms,p.parking,p.floors,
      p.furnishing,p.construction,p.facing,p.ownership,p.registration,p.availability,p.publication,p.verified,p.featured,p.amenities,p.images,p.details)
    where id=p_id returning id into saved_id;
  end if;
  if saved_id is null then raise exception 'Property was not found'; end if;
  insert into public.property_addresses(property_id,address,postal_code,visible)
    values(saved_id,coalesce(p_address->>'address',''),coalesce(p_address->>'postal_code',''),coalesce((p_address->>'visible')::boolean,false))
  on conflict(property_id) do update set address=excluded.address,postal_code=excluded.postal_code,visible=excluded.visible;
  return saved_id;
end $$;

create function public.update_lead(p_id uuid,p_status text,p_details jsonb,p_email jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  update public.leads set status=p_status,details=details||p_details, read_at=coalesce(read_at,now()) where id=p_id;
  if not found then raise exception 'Record was not found'; end if;
  if p_email is not null then
    insert into public.email_outbox(lead_id,variant,recipient,subject,body)
    values(p_id,'visit-update',p_email->>'recipient',p_email->>'subject',p_email->>'body');
  end if;
end $$;

revoke all on function public.take_rate_limit(text,text,int,int),public.submit_lead(jsonb,text,text,text),
  public.claim_email(uuid,uuid,int),public.finish_email(uuid,int,text,text,text,int),public.record_view(uuid,uuid),
  public.save_property(uuid,jsonb,jsonb),public.update_lead(uuid,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.take_rate_limit(text,text,int,int),public.submit_lead(jsonb,text,text,text),
  public.claim_email(uuid,uuid,int),public.finish_email(uuid,int,text,text,text,int),public.record_view(uuid,uuid),
  public.save_property(uuid,jsonb,jsonb),public.update_lead(uuid,text,jsonb,jsonb) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('khara-media','khara-media',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
create unique index single_owner on public.user_roles(role) where role='owner';

create function public.catalog_category_stats() returns table(slug text,count bigint)
language sql stable set search_path = '' as $$
  select c.slug,count(p.id) from public.categories c left join public.properties p
    on p.category=c.slug and p.publication='published' where c.active group by c.slug;
$$;
create function public.catalog_location_stats() returns table(slug text,count bigint,starting numeric)
language sql stable set search_path = '' as $$
  select l.slug,count(p.id),min(p.price) filter(where p.listing_type='buy' and p.availability in ('Available','Under Offer'))
    from public.locations l left join public.properties p
    on p.location=l.slug and p.publication='published' where l.active group by l.slug;
$$;
