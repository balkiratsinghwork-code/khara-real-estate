create function public.inquiry_trend() returns table(day date,count bigint) language sql stable set search_path = '' as $$
  select d::date,count(l.id)
  from generate_series((now() at time zone 'Asia/Kolkata')::date-13,(now() at time zone 'Asia/Kolkata')::date,'1 day'::interval) d
  left join public.leads l on l.kind='inquiry' and l.created_at >= (d at time zone 'Asia/Kolkata')
    and l.created_at < ((d+'1 day'::interval) at time zone 'Asia/Kolkata')
  group by d order by d;
$$;
create function public.find_customers(p_search text,p_status text,p_id uuid,p_offset int,p_limit int)
returns table(id uuid,name text,email text,phone text,active boolean,deletion_requested boolean,created_at timestamptz,
  email_verified boolean,saved bigint,inquiries bigint,visits bigint)
language sql stable security definer set search_path = '' as $$
  select p.id,p.name,u.email::text,p.phone,p.active,p.deletion_requested,p.created_at,u.email_confirmed_at is not null,
    (select count(*) from public.wishlists w where w.user_id=p.id),
    (select count(*) from public.leads l where l.user_id=p.id and l.kind='inquiry'),
    (select count(*) from public.leads l where l.user_id=p.id and l.kind='visit')
  from public.profiles p join auth.users u on u.id=p.id
  where not exists(select 1 from public.user_roles r where r.user_id=p.id)
    and (p_id is null or p.id=p_id)
    and (p_search='' or p.name ilike '%'||p_search||'%' or u.email ilike '%'||p_search||'%' or p.phone ilike '%'||p_search||'%')
    and (p_status='' or (p_status='active' and p.active) or (p_status='suspended' and not p.active) or (p_status='deletion' and p.deletion_requested))
  order by p.created_at desc,p.id offset greatest(0,p_offset) limit least(100,greatest(1,p_limit));
$$;
revoke all on function public.inquiry_trend(),public.find_customers(text,text,uuid,int,int) from public,anon,authenticated;
grant execute on function public.inquiry_trend(),public.find_customers(text,text,uuid,int,int) to service_role;
