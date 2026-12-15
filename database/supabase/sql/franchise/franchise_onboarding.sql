-- New, additive onboarding schema. Apply in the isolated preview before production.
begin;
create table public.dfm_franchises (
 user_id uuid primary key references auth.users(id) on delete cascade,
 security_choice text check(security_choice in ('skip','sms')),
 primary_name text check(primary_name is null or (char_length(btrim(primary_name)) between 1 and 60 and primary_name ~ '[[:alnum:]]')),
 secondary_name text check(secondary_name is null or (char_length(btrim(secondary_name)) between 1 and 60 and secondary_name ~ '[[:alnum:]]')),
 abbreviation text check(abbreviation is null or abbreviation ~ '^[A-Z]{3,4}$'),
 primary_colour text check(primary_colour is null or primary_colour ~ '^#[0-9A-Fa-f]{6}$'),
 secondary_colour text check(secondary_colour is null or secondary_colour ~ '^#[0-9A-Fa-f]{6}$'),
 tertiary_colour text check(tertiary_colour is null or tertiary_colour ~ '^#[0-9A-Fa-f]{6}$'),
 accent_colour text check(accent_colour is null or accent_colour ~ '^#[0-9A-Fa-f]{6}$'),
 identity_revision uuid not null default gen_random_uuid(),
 approved_logo_id uuid,
 launched_at timestamptz,
 updated_at timestamptz not null default now(),
 check(primary_colour is null or secondary_colour is null or lower(primary_colour)<>lower(secondary_colour)),
 check(launched_at is null or (security_choice is not null and primary_name is not null and secondary_name is not null and abbreviation is not null and primary_colour is not null and secondary_colour is not null and approved_logo_id is not null))
);
alter table public.dfm_franchises enable row level security;
revoke all on public.dfm_franchises from public, anon, authenticated;
grant select on public.dfm_franchises to authenticated;
grant select,insert,update on public.dfm_franchises to service_role;
create unique index dfm_unique_launched_franchise_name on public.dfm_franchises(lower(btrim(primary_name)),lower(btrim(secondary_name))) where launched_at is not null;
create policy dfm_franchise_owner_read on public.dfm_franchises for select to authenticated using(
 (select auth.uid())=user_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false'
);
-- Explicitly check provider-owned identity and factors, never user-editable metadata.
create function public.dfm_franchise_access(p_user uuid,p_aal text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=p_user and u.email_confirmed_at is not null and not u.is_anonymous)
 and exists(select 1 from public.dfm_account_profiles p where p.user_id=p_user)
 and (p_aal='aal2' or not exists(select 1 from auth.mfa_factors f where f.user_id=p_user and f.status='verified'));
$$;
revoke all on function public.dfm_franchise_access(uuid,text) from public,anon,authenticated;
grant execute on function public.dfm_franchise_access(uuid,text) to service_role;
create function public.dfm_save_franchise(p_patch jsonb) returns public.dfm_franchises language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); oldrow public.dfm_franchises; result public.dfm_franchises; changed boolean;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 if jsonb_typeof(p_patch) is distinct from 'object' or p_patch='{}'::jsonb or exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('security_choice','primary_name','secondary_name','abbreviation','primary_colour','secondary_colour','tertiary_colour','accent_colour')) then raise exception 'Invalid franchise fields';end if;
 if p_patch ? 'security_choice' and (coalesce(p_patch->>'security_choice','') not in ('skip','sms') or (p_patch->>'security_choice'='sms' and not exists(select 1 from auth.mfa_factors f where f.user_id=uid and f.status='verified' and f.factor_type='phone'))) then raise exception 'Invalid security choice';end if;
 if p_patch ? 'security_choice' and p_patch->>'security_choice'='skip' and exists(select 1 from auth.mfa_factors f where f.user_id=uid and f.status='verified') then raise exception 'Existing MFA must not be bypassed';end if;
 insert into public.dfm_franchises(user_id) values(uid) on conflict(user_id) do nothing;
 select * into oldrow from public.dfm_franchises where user_id=uid for update;
 changed:=(p_patch-'security_choice')<>'{}'::jsonb;
 if oldrow.launched_at is not null and changed then raise exception 'Launched identity is locked';end if;
 if changed and oldrow.security_choice is null then raise exception 'Complete account security first';end if;
 update public.dfm_franchises set
 security_choice=case when p_patch?'security_choice' then p_patch->>'security_choice' else security_choice end,
 primary_name=case when p_patch?'primary_name' then btrim(p_patch->>'primary_name') else primary_name end,
 secondary_name=case when p_patch?'secondary_name' then btrim(p_patch->>'secondary_name') else secondary_name end,
 abbreviation=case when p_patch?'abbreviation' then p_patch->>'abbreviation' else abbreviation end,
 primary_colour=case when p_patch?'primary_colour' then upper(p_patch->>'primary_colour') else primary_colour end,
 secondary_colour=case when p_patch?'secondary_colour' then upper(p_patch->>'secondary_colour') else secondary_colour end,
 tertiary_colour=case when p_patch?'tertiary_colour' then upper(p_patch->>'tertiary_colour') else tertiary_colour end,
 accent_colour=case when p_patch?'accent_colour' then upper(p_patch->>'accent_colour') else accent_colour end,
 identity_revision=case when changed then gen_random_uuid() else identity_revision end,
 approved_logo_id=case when changed then null else approved_logo_id end,
 updated_at=now() where user_id=uid returning * into result;
 return result;
end;$$;
revoke all on function public.dfm_save_franchise(jsonb) from public,anon,authenticated;
grant execute on function public.dfm_save_franchise(jsonb) to authenticated;
commit;
