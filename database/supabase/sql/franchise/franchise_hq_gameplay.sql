-- DFM Franchise HQ gameplay foundation.
-- Source migration only. Apply to DFM-Preview first after explicit migration approval.
-- The $100,000 AUD starting balance and all prices/revenue values are initial balancing defaults.
begin;

create table public.dfm_franchise_rank_definitions (
  rank smallint primary key check (rank between 1 and 5),
  rank_name text not null unique,
  required_xp integer not null unique check (required_xp >= 0)
);
insert into public.dfm_franchise_rank_definitions(rank,rank_name,required_xp) values
 (1,'Grassroot Start-up Club',0),
 (2,'Community Club',1000),
 (3,'Established Club',3000),
 (4,'Regional Club',6500),
 (5,'Elite Club',12000)
on conflict(rank) do update set rank_name=excluded.rank_name,required_xp=excluded.required_xp;

create table public.dfm_franchise_catalog (
  item_key text primary key check (item_key ~ '^[a-z][a-z0-9_]{2,63}$'),
  display_name text not null,
  item_kind text not null check (item_kind in ('stadium','facility','commercial_asset','transport')),
  category text not null,
  required_rank smallint not null references public.dfm_franchise_rank_definitions(rank),
  purchase_price_minor bigint not null check (purchase_price_minor >= 0),
  weekly_income_minor bigint not null default 0 check (weekly_income_minor >= 0),
  weekly_expense_minor bigint not null default 0 check (weekly_expense_minor >= 0),
  construction_days smallint not null default 0 check (construction_days between 0 and 365),
  max_level smallint not null default 1 check (max_level between 1 and 10),
  prerequisites text[] not null default '{}',
  description text not null
);
insert into public.dfm_franchise_catalog
(item_key,display_name,item_kind,category,required_rank,purchase_price_minor,weekly_income_minor,weekly_expense_minor,construction_days,max_level,prerequisites,description)
values
 ('field_upgrade','Upgrade Field','stadium','playing_surface',1,1000000,0,0,2,5,'{}','Improve the playing surface and field infrastructure.'),
 ('seating_upgrade','Upgrade Seating','stadium','seating',1,1500000,0,0,3,5,'{}','Increase spectator seating capacity.'),
 ('grandstand_upgrade','Upgrade Grandstand','stadium','grandstand',3,8000000,0,0,7,5,'{seating_upgrade}','Develop a permanent grandstand and match-day infrastructure.'),
 ('stadium_conversion','Upgrade to Stadium','stadium','stadium_conversion',4,25000000,0,0,14,5,'{grandstand_upgrade}','Convert the home ground into a developed stadium.'),
 ('carpark_upgrade','Upgrade Carpark','transport','parking',1,1000000,0,0,2,5,'{}','Increase parking capacity and improve vehicle access.'),
 ('training_ground','Training Ground','facility','player_development',2,6000000,0,200000,5,4,'{}','Unlock fantasy squad preparation, lineup planning and player performance analysis.'),
 ('medical_centre','Medical Centre','facility','availability',2,5000000,0,180000,5,4,'{}','Unlock injury monitoring, medical reports and player availability tracking.'),
 ('recovery_centre','Recovery Centre','facility','recovery',3,7500000,0,220000,6,4,'{medical_centre}','Unlock weekly workload, recovery and squad availability management.'),
 ('junior_academy','Junior Academy','facility','youth_development',3,9000000,0,250000,7,4,'{}','Unlock junior franchise prospect pathways and youth development tools.'),
 ('centre_of_excellence','Centre of Excellence','facility','advanced_analysis',4,18000000,0,450000,10,4,'{training_ground,junior_academy}','Unlock advanced player analysis, scouting and development intelligence.'),
 ('franchise_head_office','Franchise Head Office','facility','administration',4,15000000,0,350000,10,4,'{}','Unlock central franchise administration and operational management.'),
 ('franchise_hq_tower','Franchise HQ Tower','facility','executive_management',5,50000000,0,900000,21,4,'{franchise_head_office}','Unlock advanced executive reporting and high-level franchise management.'),
 ('merchandise_store','Merchandise Store','commercial_asset','retail',2,2500000,400000,150000,4,3,'{}','Generate franchise income through merchandise sales.'),
 ('leagues_club','Pub / Leagues Club','commercial_asset','hospitality',3,12000000,1000000,400000,10,3,'{}','Generate hospitality and club revenue.'),
 ('motel','Motel / Hotel','commercial_asset','accommodation',3,9000000,800000,350000,9,3,'{}','Generate accommodation revenue; upgrades represent progression to a hotel.'),
 ('apartments','Small Apartments / Apartment Blocks','commercial_asset','residential',4,18000000,1200000,400000,14,3,'{}','Generate rental income; upgrades represent larger apartment developments.'),
 ('team_bus','Team Bus','transport','team_transport',2,4500000,0,100000,2,3,'{}','Provide franchise team transport.'),
 ('fan_bus','Fan Bus','transport','supporter_transport',3,6000000,0,150000,2,3,'{team_bus}','Provide supporter transport for franchise match days.')
on conflict(item_key) do update set
 display_name=excluded.display_name,item_kind=excluded.item_kind,category=excluded.category,
 required_rank=excluded.required_rank,purchase_price_minor=excluded.purchase_price_minor,
 weekly_income_minor=excluded.weekly_income_minor,weekly_expense_minor=excluded.weekly_expense_minor,
 construction_days=excluded.construction_days,max_level=excluded.max_level,
 prerequisites=excluded.prerequisites,description=excluded.description;

create table public.dfm_franchise_progress (
  user_id uuid primary key references public.dfm_franchises(user_id) on delete cascade,
  experience integer not null default 0 check (experience >= 0),
  current_rank smallint not null default 1 references public.dfm_franchise_rank_definitions(rank),
  balance_minor bigint not null default 10000000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.dfm_franchise_progress(user_id)
select user_id from public.dfm_franchises
on conflict(user_id) do nothing;

create table public.dfm_franchise_experience_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
  event_key text not null,
  source_ref text not null,
  experience_awarded integer not null check (experience_awarded > 0),
  created_at timestamptz not null default now(),
  unique(user_id,event_key,source_ref)
);

create table public.dfm_franchise_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
  item_key text not null references public.dfm_franchise_catalog(item_key),
  level smallint not null default 1 check(level between 1 and 10),
  status text not null check(status in ('under_construction','operational','suspended')),
  purchase_price_minor bigint not null check(purchase_price_minor >= 0),
  purchased_at timestamptz not null default now(),
  operational_at timestamptz,
  unique(user_id,item_key)
);

create table public.dfm_franchise_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
  entry_type text not null check(entry_type in ('starting_balance','purchase','upgrade','commercial_income','operating_expense')),
  amount_minor bigint not null check(amount_minor <> 0),
  currency char(3) not null default 'AUD' check(currency='AUD'),
  description text not null,
  source_key text,
  source_ref text,
  created_at timestamptz not null default now(),
  unique(user_id,source_key,source_ref)
);

create function public.dfm_franchise_opening_balance() returns trigger
language plpgsql security definer set search_path=''
as $function$
begin
 if new.balance_minor>0 then
  insert into public.dfm_franchise_ledger(user_id,entry_type,amount_minor,description,source_key,source_ref)
  values(new.user_id,'starting_balance',new.balance_minor,'Opening franchise balance','opening_balance','initial')
  on conflict(user_id,source_key,source_ref) do nothing;
 end if;
 return new;
end;
$function$;
revoke all on function public.dfm_franchise_opening_balance() from public,anon,authenticated;
create trigger dfm_franchise_opening_balance_after_insert
 after insert on public.dfm_franchise_progress
 for each row execute function public.dfm_franchise_opening_balance();

insert into public.dfm_franchise_ledger(user_id,entry_type,amount_minor,description,source_key,source_ref)
select user_id,'starting_balance',balance_minor,'Opening franchise balance','opening_balance','initial'
from public.dfm_franchise_progress where balance_minor>0
on conflict(user_id,source_key,source_ref) do nothing;

create table public.dfm_franchise_finance_cycles (
  user_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
  week_start date not null,
  settled_at timestamptz not null default now(),
  primary key(user_id,week_start)
);

create table public.dfm_franchise_staff_roles (
  role_key text primary key,
  display_name text not null,
  required_rank smallint not null references public.dfm_franchise_rank_definitions(rank),
  weekly_salary_minor bigint not null check(weekly_salary_minor>=0),
  responsibility text not null
);
insert into public.dfm_franchise_staff_roles(role_key,display_name,required_rank,weekly_salary_minor,responsibility) values
 ('head_coach','Head Coach',1,120000,'Weekly fantasy squad planning and coaching reports.'),
 ('groundskeeper','Groundskeeper',1,80000,'Home-ground, field and stadium maintenance coordination.'),
 ('assistant_coach','Assistant Coach',2,100000,'Squad analysis and lineup preparation support.'),
 ('medical_manager','Medical Manager',2,120000,'Injury and availability reporting coordination.'),
 ('recruitment_manager','Recruitment Manager',3,150000,'Player research, prospect monitoring and recruitment reports.'),
 ('finance_manager','Finance Manager',3,120000,'Franchise budgets, ledger reporting and expenditure oversight.'),
 ('commercial_manager','Commercial Manager',3,120000,'Commercial asset performance and revenue reporting.'),
 ('operations_manager','Operations Manager',4,180000,'Clubhouse, facility and transport operations.'),
 ('chief_executive','Chief Executive',5,300000,'Executive reporting and strategic franchise oversight.')
on conflict(role_key) do update set display_name=excluded.display_name,required_rank=excluded.required_rank,weekly_salary_minor=excluded.weekly_salary_minor,responsibility=excluded.responsibility;

create table public.dfm_franchise_staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
  role_key text not null references public.dfm_franchise_staff_roles(role_key),
  status text not null default 'active' check(status in ('active','dismissed')),
  hired_at timestamptz not null default now(),
  dismissed_at timestamptz
);
create unique index dfm_franchise_staff_one_active_role on public.dfm_franchise_staff(user_id,role_key) where status='active';

alter table public.dfm_franchise_rank_definitions enable row level security;
alter table public.dfm_franchise_catalog enable row level security;
alter table public.dfm_franchise_progress enable row level security;
alter table public.dfm_franchise_experience_events enable row level security;
alter table public.dfm_franchise_inventory enable row level security;
alter table public.dfm_franchise_ledger enable row level security;
alter table public.dfm_franchise_finance_cycles enable row level security;
alter table public.dfm_franchise_staff_roles enable row level security;
alter table public.dfm_franchise_staff enable row level security;

revoke all on public.dfm_franchise_rank_definitions,public.dfm_franchise_catalog,public.dfm_franchise_progress,
 public.dfm_franchise_experience_events,public.dfm_franchise_inventory,public.dfm_franchise_ledger,
 public.dfm_franchise_finance_cycles from public,anon,authenticated;
revoke all on public.dfm_franchise_staff_roles,public.dfm_franchise_staff from public,anon,authenticated;
grant select on public.dfm_franchise_rank_definitions,public.dfm_franchise_catalog to authenticated;
grant select on public.dfm_franchise_progress,public.dfm_franchise_inventory,public.dfm_franchise_ledger to authenticated;
grant all on public.dfm_franchise_rank_definitions,public.dfm_franchise_catalog,public.dfm_franchise_progress,
 public.dfm_franchise_experience_events,public.dfm_franchise_inventory,public.dfm_franchise_ledger,
 public.dfm_franchise_finance_cycles to service_role;
grant all on public.dfm_franchise_staff_roles,public.dfm_franchise_staff to service_role;
grant select on public.dfm_franchise_staff_roles,public.dfm_franchise_staff to authenticated;

create policy dfm_franchise_progress_owner_read on public.dfm_franchise_progress
 for select to authenticated using(user_id=(select auth.uid()));
create policy dfm_franchise_inventory_owner_read on public.dfm_franchise_inventory
 for select to authenticated using(user_id=(select auth.uid()));
create policy dfm_franchise_ledger_owner_read on public.dfm_franchise_ledger
 for select to authenticated using(user_id=(select auth.uid()));
create policy dfm_franchise_rank_authenticated_read on public.dfm_franchise_rank_definitions
 for select to authenticated using(true);
create policy dfm_franchise_catalog_authenticated_read on public.dfm_franchise_catalog
 for select to authenticated using(true);
create policy dfm_franchise_staff_roles_authenticated_read on public.dfm_franchise_staff_roles
 for select to authenticated using(true);
create policy dfm_franchise_staff_owner_read on public.dfm_franchise_staff
 for select to authenticated using(user_id=(select auth.uid()));

create function public.dfm_franchise_hq_state() returns jsonb
language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); p public.dfm_franchise_progress; result jsonb;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then
   raise exception 'Authentication required' using errcode='42501';
 end if;
 insert into public.dfm_franchise_progress(user_id) values(uid) on conflict(user_id) do nothing;
 update public.dfm_franchise_inventory set status='operational'
 where user_id=uid and status='under_construction' and operational_at<=now();
 select * into p from public.dfm_franchise_progress where user_id=uid;
 select jsonb_build_object(
  'experience',p.experience,'rank',p.current_rank,'balance_minor',p.balance_minor,
  'rank_definitions',(select coalesce(jsonb_agg(jsonb_build_object('rank',rank,'name',rank_name,'required_xp',required_xp) order by rank),'[]'::jsonb) from public.dfm_franchise_rank_definitions),
  'catalog',(select coalesce(jsonb_agg(jsonb_build_object('key',item_key,'name',display_name,'kind',item_kind,'category',category,'required_rank',required_rank,'purchase_price_minor',purchase_price_minor,'weekly_income_minor',weekly_income_minor,'weekly_expense_minor',weekly_expense_minor,'construction_days',construction_days,'max_level',max_level,'prerequisites',prerequisites,'description',description) order by required_rank,item_kind,display_name),'[]'::jsonb) from public.dfm_franchise_catalog),
  'holdings',(select coalesce(jsonb_agg(jsonb_build_object('item_key',i.item_key,'level',i.level,'status',i.status,'operational_at',i.operational_at,'purchased_at',i.purchased_at) order by i.purchased_at),'[]'::jsonb) from public.dfm_franchise_inventory i where i.user_id=uid),
  'staff_roles',(select coalesce(jsonb_agg(jsonb_build_object('role_key',r.role_key,'name',r.display_name,'required_rank',r.required_rank,'weekly_salary_minor',r.weekly_salary_minor,'responsibility',r.responsibility) order by r.required_rank,r.display_name),'[]'::jsonb) from public.dfm_franchise_staff_roles r),
  'staff',(select coalesce(jsonb_agg(jsonb_build_object('role_key',s.role_key,'name',r.display_name,'status',s.status,'hired_at',s.hired_at,'weekly_salary_minor',r.weekly_salary_minor) order by s.hired_at),'[]'::jsonb) from public.dfm_franchise_staff s join public.dfm_franchise_staff_roles r using(role_key) where s.user_id=uid and s.status='active'),
  'ledger',(select coalesce(jsonb_agg(jsonb_build_object('entry_type',l.entry_type,'amount_minor',l.amount_minor,'description',l.description,'created_at',l.created_at) order by l.created_at desc),'[]'::jsonb) from (select * from public.dfm_franchise_ledger where user_id=uid order by created_at desc limit 20) l),
  'weekly_summary',(select jsonb_build_object('income_minor',coalesce(sum(c.weekly_income_minor*i.level),0),'expense_minor',coalesce(sum(c.weekly_expense_minor*i.level),0)+(select coalesce(sum(r.weekly_salary_minor),0) from public.dfm_franchise_staff s join public.dfm_franchise_staff_roles r using(role_key) where s.user_id=uid and s.status='active'),'net_minor',coalesce(sum((c.weekly_income_minor-c.weekly_expense_minor)*i.level),0)-(select coalesce(sum(r.weekly_salary_minor),0) from public.dfm_franchise_staff s join public.dfm_franchise_staff_roles r using(role_key) where s.user_id=uid and s.status='active')) from public.dfm_franchise_inventory i join public.dfm_franchise_catalog c using(item_key) where i.user_id=uid and i.status='operational')
 ) into result;
 return result;
end;
$$;

create function public.dfm_franchise_purchase(p_item_key text) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); p public.dfm_franchise_progress; c public.dfm_franchise_catalog; missing text;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_item_key is null or p_item_key !~ '^[a-z][a-z0-9_]{2,63}$' then raise exception 'Invalid item.'; end if;
 select * into c from public.dfm_franchise_catalog where item_key=p_item_key;
 if not found then raise exception 'Unknown item.'; end if;
 insert into public.dfm_franchise_progress(user_id) values(uid) on conflict(user_id) do nothing;
 select * into p from public.dfm_franchise_progress where user_id=uid for update;
 if p.current_rank<c.required_rank then raise exception 'Franchise rank has not unlocked this item.' using errcode='23514'; end if;
 if exists(select 1 from public.dfm_franchise_inventory where user_id=uid and item_key=p_item_key) then raise exception 'Item already owned.'; end if;
 select prereq into missing from unnest(c.prerequisites) prereq
 where not exists(select 1 from public.dfm_franchise_inventory i where i.user_id=uid and i.item_key=prereq and i.status='operational') limit 1;
 if missing is not null then raise exception 'Required infrastructure is not operational.' using errcode='23514'; end if;
 if p.balance_minor<c.purchase_price_minor then raise exception 'Insufficient franchise funds.' using errcode='23514'; end if;
 update public.dfm_franchise_progress set balance_minor=balance_minor-c.purchase_price_minor,updated_at=now() where user_id=uid;
 insert into public.dfm_franchise_inventory(user_id,item_key,level,status,purchase_price_minor,operational_at)
 values(uid,p_item_key,1,case when c.construction_days=0 then 'operational' else 'under_construction' end,c.purchase_price_minor,case when c.construction_days=0 then now() else now()+make_interval(days=>c.construction_days) end);
 insert into public.dfm_franchise_ledger(user_id,entry_type,amount_minor,description,source_key,source_ref)
 values(uid,'purchase',-c.purchase_price_minor,'Purchased '||c.display_name,'purchase',p_item_key);
 return public.dfm_franchise_hq_state();
end;
$$;

create function public.dfm_franchise_upgrade(p_item_key text) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); p public.dfm_franchise_progress; c public.dfm_franchise_catalog; i public.dfm_franchise_inventory; price bigint;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into c from public.dfm_franchise_catalog where item_key=p_item_key;
 if not found then raise exception 'Unknown item.'; end if;
 select * into i from public.dfm_franchise_inventory where user_id=uid and item_key=p_item_key for update;
 if not found or i.status<>'operational' then raise exception 'Item must be operational before upgrading.'; end if;
 if i.level>=c.max_level then raise exception 'Maximum upgrade level reached.'; end if;
 price:=greatest(10000,(c.purchase_price_minor*i.level)/2);
 select * into p from public.dfm_franchise_progress where user_id=uid for update;
 if p.current_rank<c.required_rank or p.balance_minor<price then raise exception 'Rank or funds are insufficient for this upgrade.' using errcode='23514'; end if;
 update public.dfm_franchise_progress set balance_minor=balance_minor-price,updated_at=now() where user_id=uid;
 update public.dfm_franchise_inventory set level=level+1 where id=i.id;
 insert into public.dfm_franchise_ledger(user_id,entry_type,amount_minor,description,source_key,source_ref)
 values(uid,'upgrade',-price,'Upgraded '||c.display_name||' to Level '||(i.level+1),'upgrade',p_item_key||':'||(i.level+1));
 return public.dfm_franchise_hq_state();
end;
$$;

create function public.dfm_franchise_settle_weekly_finance() returns jsonb
language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); week date:=date_trunc('week',now())::date; gross bigint; costs bigint; inserted integer;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501'; end if;
 insert into public.dfm_franchise_progress(user_id) values(uid) on conflict(user_id) do nothing;
 insert into public.dfm_franchise_finance_cycles(user_id,week_start) values(uid,week) on conflict do nothing;
 get diagnostics inserted=row_count;
 if inserted=1 then
  select coalesce(sum(c.weekly_income_minor*i.level),0),coalesce(sum(c.weekly_expense_minor*i.level),0)
   into gross,costs from public.dfm_franchise_inventory i join public.dfm_franchise_catalog c using(item_key)
   where i.user_id=uid and i.status='operational';
  costs:=costs+(select coalesce(sum(r.weekly_salary_minor),0) from public.dfm_franchise_staff s join public.dfm_franchise_staff_roles r using(role_key) where s.user_id=uid and s.status='active');
  if gross>0 then
   insert into public.dfm_franchise_ledger(user_id,entry_type,amount_minor,description,source_key,source_ref)
   values(uid,'commercial_income',gross,'Weekly commercial asset income','weekly_income',week::text);
  end if;
  if costs>0 then
   insert into public.dfm_franchise_ledger(user_id,entry_type,amount_minor,description,source_key,source_ref)
   values(uid,'operating_expense',-costs,'Weekly facility and asset operating expenses','weekly_expense',week::text);
  end if;
  update public.dfm_franchise_progress set balance_minor=balance_minor+gross-costs,updated_at=now() where user_id=uid;
 end if;
 return public.dfm_franchise_hq_state();
end;
$$;

create function public.dfm_franchise_hire_staff(p_role_key text) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare uid uuid:=auth.uid(); p public.dfm_franchise_progress; r public.dfm_franchise_staff_roles;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into r from public.dfm_franchise_staff_roles where role_key=p_role_key;
 if not found then raise exception 'Unknown staff role.'; end if;
 insert into public.dfm_franchise_progress(user_id) values(uid) on conflict(user_id) do nothing;
 select * into p from public.dfm_franchise_progress where user_id=uid for update;
 if p.current_rank<r.required_rank then raise exception 'Franchise rank has not unlocked this staff role.' using errcode='23514'; end if;
 if exists(select 1 from public.dfm_franchise_staff where user_id=uid and role_key=p_role_key and status='active') then raise exception 'This role is already filled.'; end if;
 insert into public.dfm_franchise_staff(user_id,role_key,status) values(uid,p_role_key,'active');
 return public.dfm_franchise_hq_state();
end;
$function$;

create function public.dfm_franchise_dismiss_staff(p_role_key text) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare uid uuid:=auth.uid();
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501'; end if;
 update public.dfm_franchise_staff set status='dismissed',dismissed_at=now()
 where user_id=uid and role_key=p_role_key and status='active';
 if not found then raise exception 'No active staff member found for this role.'; end if;
 return public.dfm_franchise_hq_state();
end;
$function$;

create function public.dfm_franchise_award_experience(p_user_id uuid,p_event_key text,p_source_ref text,p_experience integer) returns void
language plpgsql security definer set search_path=''
as $$
declare added integer;
begin
 if p_user_id is null or p_event_key is null or p_event_key !~ '^[a-z][a-z0-9_]{2,63}$'
   or p_source_ref is null or char_length(p_source_ref) not between 1 and 160
   or p_experience is null or p_experience<1 or p_experience>5000 then raise exception 'Invalid experience event.'; end if;
 insert into public.dfm_franchise_experience_events(user_id,event_key,source_ref,experience_awarded)
 values(p_user_id,p_event_key,p_source_ref,p_experience) on conflict(user_id,event_key,source_ref) do nothing;
 get diagnostics added=row_count;
 if added=1 then
  insert into public.dfm_franchise_progress(user_id) values(p_user_id) on conflict(user_id) do nothing;
  update public.dfm_franchise_progress p set
   experience=p.experience+p_experience,
   current_rank=(select max(r.rank) from public.dfm_franchise_rank_definitions r where r.required_xp<=p.experience+p_experience),
   updated_at=now()
  where p.user_id=p_user_id;
 end if;
end;
$$;

revoke all on function public.dfm_franchise_hq_state(),public.dfm_franchise_purchase(text),
 public.dfm_franchise_upgrade(text),public.dfm_franchise_settle_weekly_finance(),
 public.dfm_franchise_award_experience(uuid,text,text,integer) from public,anon,authenticated;
revoke all on function public.dfm_franchise_hire_staff(text),public.dfm_franchise_dismiss_staff(text) from public,anon,authenticated;
grant execute on function public.dfm_franchise_hq_state(),public.dfm_franchise_purchase(text),
 public.dfm_franchise_upgrade(text),public.dfm_franchise_settle_weekly_finance(),
 public.dfm_franchise_hire_staff(text),public.dfm_franchise_dismiss_staff(text) to authenticated;
grant execute on function public.dfm_franchise_award_experience(uuid,text,text,integer) to service_role;

commit;
