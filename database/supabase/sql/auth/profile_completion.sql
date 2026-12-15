-- Review and apply in an isolated Supabase staging project before enabling the UI.
-- This is an approved SQL source file, not an applied migration.
begin;
create table public.dfm_account_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 100 and first_name ~ '[^[:space:]]'),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 100 and last_name ~ '[^[:space:]]'),
  postcode text not null check (char_length(btrim(postcode)) between 1 and 20 and postcode ~ '[^[:space:]]'),
  completed_at timestamptz not null default now()
);
alter table public.dfm_account_profiles enable row level security;
revoke all on public.dfm_account_profiles from public, anon, authenticated;
grant select on public.dfm_account_profiles to authenticated;
grant insert (user_id, first_name, last_name, postcode) on public.dfm_account_profiles to authenticated;
create policy dfm_profile_select_own on public.dfm_account_profiles
  for select to authenticated using ((select auth.uid()) = user_id and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
create policy dfm_profile_insert_own on public.dfm_account_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id and coalesce((select auth.jwt())->>'is_anonymous','false') = 'false');
-- No client UPDATE or DELETE. The profile is non-privileged contact data.
-- Future game tables/APIs must independently enforce profile existence, verified
-- identity, required MFA assurance and role/ownership. Do not use user metadata for authorization.
commit;
