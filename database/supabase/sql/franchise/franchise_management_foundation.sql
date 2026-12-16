-- DFM franchise management foundation.
-- SOURCE DRAFT ONLY: do not apply to hosted Supabase without separate approval.
-- Apply after franchise_onboarding.sql and home_ground_selection.sql.
begin;
create table public.dfm_franchise_rank_definitions(
 level smallint primary key check(level>=1),
 name text not null check(char_length(btrim(name)) between 1 and 80),
 experience_required bigint not null unique check(experience_required>=0),
 unlock_keys text[] not null default '{}',
 is_active boolean not null default true
);
insert into public.dfm_franchise_rank_definitions(level,name,experience_required,unlock_keys) values
 (1,'Grassroot Start-up Club',0,array['starter_ground','basic_training_facility']),
 (2,'Community Club',1000,array['staff_recruitment','facility_upgrade_1']),
 (3,'Established Club',3000,array['stadium_upgrade_1','scouting_facility']),
 (4,'Regional Club',6500,array['facility_upgrade_2','expanded_staff']),
 (5,'Elite Club',12000,array['stadium_upgrade_2','premium_training']);
create table public.dfm_franchise_progress(
 franchise_id uuid primary key references public.dfm_franchises(user_id) on delete cascade,
 experience bigint not null default 0 check(experience>=0),
 current_level smallint not null default 1 references public.dfm_franchise_rank_definitions(level),
 updated_at timestamptz not null default now()
);
create table public.dfm_franchise_experience_events(
 id uuid primary key default gen_random_uuid(),
 franchise_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
 event_key text not null,
 experience_delta bigint not null check(experience_delta>0),
 source_reference text,
 created_at timestamptz not null default now(),
 unique(franchise_id,event_key)
);
create table public.dfm_stadiums(
 id uuid primary key default gen_random_uuid(),
 franchise_id uuid not null unique references public.dfm_franchises(user_id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 2 and 100),
 level smallint not null default 1 check(level>=1),
 capacity integer not null default 500 check(capacity>=0),
 seated_capacity integer not null default 100 check(seated_capacity>=0),
 standing_capacity integer not null default 400 check(standing_capacity>=0),
 condition smallint not null default 100 check(condition between 0 and 100),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(capacity=seated_capacity+standing_capacity)
);
create table public.dfm_franchise_staff(
 id uuid primary key default gen_random_uuid(),
 franchise_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 2 and 100),
 role text not null check(role in ('head_coach','assistant_coach','trainer','physiotherapist','scout','operations_manager','groundskeeper','finance_manager')),
 experience_years integer not null default 0 check(experience_years>=0),
 skill_rating smallint not null default 1 check(skill_rating between 1 and 100),
 annual_salary_minor bigint not null check(annual_salary_minor>=0),
 contract_starts date not null,
 contract_ends date not null,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(contract_ends>=contract_starts)
);
create table public.dfm_franchise_facilities(
 id uuid primary key default gen_random_uuid(),
 franchise_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 2 and 100),
 facility_type text not null check(facility_type in ('training','medical','administration','scouting','recovery','youth_development')),
 level smallint not null default 1 check(level>=1),
 condition smallint not null default 100 check(condition between 0 and 100),
 annual_maintenance_minor bigint not null default 0 check(annual_maintenance_minor>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(franchise_id,facility_type)
);
create table public.dfm_franchise_assets(
 id uuid primary key default gen_random_uuid(),
 franchise_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 2 and 120),
 category text not null check(category in ('stadium','facility','equipment','vehicle','technology','land','other')),
 acquired_on date not null,
 acquisition_cost_minor bigint not null check(acquisition_cost_minor>=0),
 useful_life_years smallint not null check(useful_life_years between 1 and 100),
 residual_value_minor bigint not null default 0 check(residual_value_minor>=0),
 annual_maintenance_minor bigint not null default 0 check(annual_maintenance_minor>=0),
 status text not null default 'in_service' check(status in ('in_service','under_maintenance','disposed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(residual_value_minor<=acquisition_cost_minor)
);
create table public.dfm_franchise_ledger(
 id uuid primary key default gen_random_uuid(),
 franchise_id uuid not null references public.dfm_franchises(user_id) on delete cascade,
 occurred_at timestamptz not null,
 entry_kind text not null check(entry_kind in ('income','expense','capital_purchase','asset_disposal','transfer')),
 category text not null check(char_length(btrim(category)) between 1 and 60),
 description text not null check(char_length(btrim(description)) between 1 and 240),
 amount_minor bigint not null check(amount_minor>0),
 currency char(3) not null default 'AUD' check(currency='AUD'),
 reference text,
 idempotency_key text not null,
 created_at timestamptz not null default now(),
 unique(franchise_id,idempotency_key)
);
create index dfm_staff_franchise_active_idx on public.dfm_franchise_staff(franchise_id,is_active);
create index dfm_facilities_franchise_idx on public.dfm_franchise_facilities(franchise_id);
create index dfm_assets_franchise_idx on public.dfm_franchise_assets(franchise_id,status);
create index dfm_ledger_franchise_date_idx on public.dfm_franchise_ledger(franchise_id,occurred_at desc);
-- All management records are private. No direct client writes are granted by this source draft.
do $$
declare t text;
begin
 foreach t in array array['dfm_franchise_rank_definitions','dfm_franchise_progress','dfm_franchise_experience_events','dfm_stadiums','dfm_franchise_staff','dfm_franchise_facilities','dfm_franchise_assets','dfm_franchise_ledger'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
end $$;
commit;
