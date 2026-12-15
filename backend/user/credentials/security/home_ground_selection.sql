-- Apply after franchise_onboarding, logo_storage and franchise_security_optional.
-- DFM classifications are game-specific, not ABS remoteness classes.
-- Initial curated PREVIEW mapping only; nationwide verified lookup must be populated before release.
begin;
create table public.dfm_postcode_ground_environment(
 postcode text primary key check(postcode ~ '^[0-9]{4}$'),
 primary_environment text not null check(primary_environment in ('metro_cbd','inner_city','suburban','coastal','regional','rural','remote')),
 secondary_environment text check(secondary_environment in ('metro_cbd','inner_city','suburban','coastal','regional','rural','remote')),
 source_note text not null,
 check(secondary_environment is null or secondary_environment<>primary_environment)
);
alter table public.dfm_postcode_ground_environment enable row level security;
revoke all on public.dfm_postcode_ground_environment from public,anon,authenticated;
grant select,insert,update on public.dfm_postcode_ground_environment to service_role;
-- Representative localities: design classifications require human/geospatial verification.
insert into public.dfm_postcode_ground_environment values
 ('2000','metro_cbd',null,'Preview: Sydney CBD; NSW Smart and Skilled regions; DFM design classification'),
 ('2010','inner_city',null,'Preview: inner Sydney; NSW Smart and Skilled regions; DFM design classification'),
 ('2560','suburban','rural','Preview: Campbelltown and surrounding localities; Australia Post postcode finder; DFM design classification'),
 ('2170','suburban',null,'Preview: Liverpool area; NSW Smart and Skilled regions; DFM design classification'),
 ('2444','regional','coastal','Preview: Port Macquarie area; ABS POA2444; DFM design classification'),
 ('2430','regional','rural','Preview: Taree area; NSW Smart and Skilled regions; DFM design classification'),
 ('2450','regional','coastal','Preview: Coffs Harbour area; DFM curated locality classification'),
 ('2500','regional','coastal','Preview: Wollongong area; DFM curated locality classification'),
 ('2250','suburban','coastal','Preview: Gosford area; DFM curated locality classification'),
 ('2095','coastal','suburban','Preview: Manly area; DFM curated locality classification'),
 ('2830','regional',null,'Preview: Dubbo area; DFM curated locality classification'),
 ('2871','rural',null,'Preview: Forbes area; DFM curated locality classification'),
 ('0872','remote','rural','Preview: remote central Australia; DFM curated locality classification'),
 ('3000','metro_cbd',null,'Preview: Melbourne CBD; DFM curated locality classification'),
 ('3065','inner_city',null,'Preview: Fitzroy area; DFM curated locality classification'),
 ('4000','metro_cbd',null,'Preview: Brisbane CBD; DFM curated locality classification'),
 ('5000','metro_cbd',null,'Preview: Adelaide CBD; DFM curated locality classification'),
 ('6000','metro_cbd',null,'Preview: Perth CBD; DFM curated locality classification'),
 ('7000','metro_cbd',null,'Preview: Hobart CBD; DFM curated locality classification'),
 ('0800','metro_cbd',null,'Preview: Darwin CBD; DFM curated locality classification'),
 ('2601','metro_cbd',null,'Preview: Canberra city; DFM curated locality classification');
create table public.dfm_home_ground_sets(
 user_id uuid primary key references public.dfm_franchises(user_id) on delete cascade,
 identity_revision uuid not null,
 logo_id uuid not null references public.dfm_logo_candidates(id),
 level smallint not null default 1 check(level=1),
 options jsonb not null check(jsonb_typeof(options)='array' and jsonb_array_length(options)=3),
 selected_slot smallint check(selected_slot between 1 and 3),
 ground_name text check(ground_name is null or (char_length(btrim(ground_name)) between 2 and 80 and ground_name ~ '[[:alnum:]]')),
 check((selected_slot is null)=(ground_name is null))
);
alter table public.dfm_home_ground_sets enable row level security;
revoke all on public.dfm_home_ground_sets from public,anon,authenticated;
grant select,insert,update on public.dfm_home_ground_sets to service_role;
alter table public.dfm_franchises add column home_ground_selected boolean not null default false;

-- The classification labels remain private. Return only rendered-scene attributes.
create function public.dfm_ground_scene(a text,b text) returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object(
 'buildings',case when 'metro_cbd' in (a,b) then 8 when 'inner_city' in (a,b) then 3 when 'regional' in (a,b) then 1 else 0 end,
 'trees',case when 'remote' in (a,b) then 3 when 'metro_cbd' in (a,b) then 5 when 'rural' in (a,b) then 9 else 11 end,
 'houses',coalesce(a in ('inner_city','suburban','regional') or b in ('inner_city','suburban','regional'),false),
 'hills',coalesce(a in ('regional','rural','remote') or b in ('regional','rural','remote'),false),
 'water',coalesce('coastal' in (a,b),false),
 'dry',coalesce('remote' in (a,b),false));
$$;
revoke all on function public.dfm_ground_scene(text,text) from public,anon,authenticated;
create function public.dfm_ground_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.identity_revision is distinct from old.identity_revision or new.approved_logo_id is distinct from old.approved_logo_id then
  new.home_ground_selected:=false;
 end if;
 if new.home_ground_selected or (old.launched_at is null and new.launched_at is not null) then
  if not new.home_ground_selected or not exists(select 1 from public.dfm_home_ground_sets g where g.user_id=new.user_id and g.identity_revision=new.identity_revision and g.logo_id=new.approved_logo_id and g.selected_slot between 1 and 3 and g.ground_name is not null) then
   raise exception 'Select a current home ground before launch' using errcode='23514';
  end if;
 end if;
 return new;
end;$$;
revoke all on function public.dfm_ground_guard() from public,anon,authenticated;
create trigger dfm_ground_guard before update on public.dfm_franchises for each row execute function public.dfm_ground_guard();

create function public.dfm_home_ground_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();f public.dfm_franchises;g public.dfm_home_ground_sets;geo public.dfm_postcode_ground_environment;scene jsonb; designs jsonb; postcode_value text; offset_value int;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 select * into f from public.dfm_franchises where user_id=uid for update;
 if not found or f.approved_logo_id is null or not exists(select 1 from public.dfm_logo_candidates c where c.id=f.approved_logo_id and c.user_id=uid and c.identity_revision=f.identity_revision) then raise exception 'Approve a current logo first';end if;
 select * into g from public.dfm_home_ground_sets where user_id=uid;
 if not found or g.identity_revision<>f.identity_revision or g.logo_id<>f.approved_logo_id then
  if f.launched_at is not null then raise exception 'Launched home ground cannot be replaced';end if;
  select btrim(p.postcode) into postcode_value from public.dfm_account_profiles p where p.user_id=uid;
  select * into geo from public.dfm_postcode_ground_environment where postcode=postcode_value;
  if not found then raise exception 'No verified postcode classification' using errcode='DF001';end if;
  scene:=public.dfm_ground_scene(geo.primary_environment,geo.secondary_environment);
  offset_value:=get_byte(uuid_send(f.approved_logo_id),0)%3;
  select jsonb_agg(jsonb_build_object('slot',i,'layout',(i-1+offset_value)%3,'scene',scene) order by i) into designs from generate_series(1,3) i;
  insert into public.dfm_home_ground_sets(user_id,identity_revision,logo_id,options) values(uid,f.identity_revision,f.approved_logo_id,designs)
  on conflict(user_id) do update set identity_revision=excluded.identity_revision,logo_id=excluded.logo_id,options=excluded.options,selected_slot=null,ground_name=null
  returning * into g;
 end if;
 return jsonb_build_object('level',g.level,'options',g.options,'selected_slot',g.selected_slot,'ground_name',g.ground_name);
end;$$;
create function public.dfm_home_ground_select(p_slot smallint,p_name text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();f public.dfm_franchises;g public.dfm_home_ground_sets;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 if p_slot is null or p_slot not between 1 and 3 or p_name is null or char_length(btrim(p_name)) not between 2 and 80 or p_name !~ '[[:alnum:]]' then raise exception 'Invalid home ground selection';end if;
 select * into f from public.dfm_franchises where user_id=uid for update;
 if not found or f.launched_at is not null or f.approved_logo_id is null then raise exception 'Home ground is unavailable or locked';end if;
 perform public.dfm_home_ground_state();
 update public.dfm_home_ground_sets set selected_slot=p_slot,ground_name=btrim(p_name) where user_id=uid and identity_revision=f.identity_revision and logo_id=f.approved_logo_id returning * into g;
 if not found then raise exception 'No current home ground options';end if;
 update public.dfm_franchises set home_ground_selected=true,updated_at=now() where user_id=uid;
 return jsonb_build_object('level',g.level,'options',g.options,'selected_slot',g.selected_slot,'ground_name',g.ground_name);
end;$$;
revoke all on function public.dfm_home_ground_state(),public.dfm_home_ground_select(smallint,text) from public,anon,authenticated;
grant execute on function public.dfm_home_ground_state(),public.dfm_home_ground_select(smallint,text) to authenticated;
commit;
