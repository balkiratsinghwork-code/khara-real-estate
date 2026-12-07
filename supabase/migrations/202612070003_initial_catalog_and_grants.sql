do $$
declare t text;
begin
  foreach t in array array['profiles','user_roles','categories','locations','properties','property_addresses',
    'wishlists','recently_viewed','property_view_events','leads','consents','internal_notes','email_outbox',
    'email_delivery_logs','admin_audit_logs','rate_limits','website_settings','private_settings','testimonials',
    'blog_posts','media_library']
  loop
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $$;
grant usage, select on sequence public.properties_reference_seq,public.property_view_events_id_seq,
  public.leads_number_seq,public.email_delivery_logs_id_seq,public.admin_audit_logs_id_seq to service_role;

create or replace function public.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,name,phone)
    values(new.id,left(coalesce(new.raw_user_meta_data->>'name',''),120),left(coalesce(new.raw_user_meta_data->>'phone',''),30));
  if new.raw_user_meta_data->>'terms_accepted' is not null then
    insert into public.consents(user_id,policy) values(new.id,'signup-terms-v1');
  end if;
  return new;
end;
$$;

insert into public.categories(slug,name,image,position) values
  ('luxury-villas','Luxury Villas','/images/villa.webp',0),
  ('independent-houses','Independent Houses','/images/house.webp',1),
  ('apartments','Apartments','/images/penthouse.webp',2),
  ('penthouses','Penthouses','/images/penthouse.webp',3),
  ('residential-plots','Residential Plots','/images/land.webp',4),
  ('agricultural-land','Agricultural Land','/images/land.webp',5),
  ('farmhouses','Farmhouses','/images/pool.webp',6),
  ('commercial-offices','Commercial Offices','/images/commercial.webp',7),
  ('shops-and-showrooms','Shops and Showrooms','/images/commercial.webp',8),
  ('industrial-properties','Industrial Properties','/images/commercial.webp',9)
on conflict (slug) do nothing;

insert into public.locations(slug,name,state,image,description,position) values
  ('ludhiana','Ludhiana','Punjab','/images/villa.webp','Explore homes, land and business spaces in Ludhiana.',0),
  ('chandigarh','Chandigarh','Chandigarh','/images/house.webp','Explore homes, land and business spaces in Chandigarh.',1),
  ('mohali','Mohali','Punjab','/images/pool.webp','Explore homes, land and business spaces in Mohali.',2),
  ('zirakpur','Zirakpur','Punjab','/images/penthouse.webp','Explore homes, land and business spaces in Zirakpur.',3),
  ('jalandhar','Jalandhar','Punjab','/images/house.webp','Explore homes, land and business spaces in Jalandhar.',4),
  ('amritsar','Amritsar','Punjab','/images/villa.webp','Explore homes, land and business spaces in Amritsar.',5),
  ('patiala','Patiala','Punjab','/images/land.webp','Explore homes, land and business spaces in Patiala.',6),
  ('new-delhi','New Delhi','Delhi','/images/penthouse.webp','Explore homes, land and business spaces in New Delhi.',7),
  ('gurugram','Gurugram','Haryana','/images/commercial.webp','Explore homes, land and business spaces in Gurugram.',8)
on conflict (slug) do nothing;
