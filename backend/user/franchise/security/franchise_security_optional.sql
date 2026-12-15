-- Additive correction; security_choice remains only for legacy launch compatibility.
begin;
update public.dfm_franchises d set security_choice=case when exists(select 1 from auth.mfa_factors f where f.user_id=d.user_id and f.status='verified' and f.factor_type='phone') then 'sms' else 'skip' end where d.security_choice is null;
alter table public.dfm_franchises alter column security_choice set default 'skip';
create or replace function public.dfm_save_franchise(p_patch jsonb) returns public.dfm_franchises language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); oldrow public.dfm_franchises; result public.dfm_franchises; changed boolean;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 if jsonb_typeof(p_patch) is distinct from 'object' or exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('security_choice','primary_name','secondary_name','abbreviation','primary_colour','secondary_colour','tertiary_colour','accent_colour')) then raise exception 'Invalid franchise fields';end if;
 if p_patch ? 'security_choice' and (coalesce(p_patch->>'security_choice','') not in ('skip','sms') or (p_patch->>'security_choice'='sms' and not exists(select 1 from auth.mfa_factors f where f.user_id=uid and f.status='verified' and f.factor_type='phone'))) then raise exception 'Invalid security choice';end if;
 if p_patch ? 'security_choice' and p_patch->>'security_choice'='skip' and exists(select 1 from auth.mfa_factors f where f.user_id=uid and f.status='verified') then raise exception 'Existing MFA must not be bypassed';end if;
 insert into public.dfm_franchises(user_id,security_choice)
 values(uid,case when exists(select 1 from auth.mfa_factors f where f.user_id=uid and f.status='verified' and f.factor_type='phone') then 'sms' else 'skip' end)
 on conflict(user_id) do nothing;
 select * into oldrow from public.dfm_franchises where user_id=uid for update;
 if p_patch='{}'::jsonb then return oldrow;end if;
 changed:=(p_patch-'security_choice')<>'{}'::jsonb;
 if oldrow.launched_at is not null and changed then raise exception 'Launched identity is locked';end if;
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
