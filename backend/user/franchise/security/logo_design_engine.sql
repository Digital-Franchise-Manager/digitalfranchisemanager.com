-- Preview design sessions: max three reservations per cycle; restart explicitly clears unapproved identity.
begin;
create table public.dfm_design_sessions (
 user_id uuid primary key references public.dfm_franchises(user_id) on delete cascade,
 cycle uuid not null default gen_random_uuid(),
 identity_revision uuid,
 brief jsonb,
 used smallint not null default 0 check(used between 0 and 3),
 updated_at timestamptz not null default now()
);
create table public.dfm_design_sample_attempts(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 cycle uuid not null,
 slot smallint not null check(slot between 1 and 3),
 created_at timestamptz not null default now(),
 unique(user_id,cycle,slot)
);
create index dfm_design_sample_date on public.dfm_design_sample_attempts(created_at);
alter table public.dfm_design_sessions enable row level security;
alter table public.dfm_design_sample_attempts enable row level security;
revoke all on public.dfm_design_sessions,public.dfm_design_sample_attempts from public,anon,authenticated;
grant select,insert,update on public.dfm_design_sessions to service_role;
grant select,insert on public.dfm_design_sample_attempts to service_role;
create function public.dfm_valid_design_brief(b jsonb) returns boolean language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(b)='object'
 and b ?& array['logo_type','crest','crest_shape','mascot','personality','detail','typography','extra_wording','direction']
 and not exists(select 1 from jsonb_object_keys(case when jsonb_typeof(b)='object' then b else '{}'::jsonb end) k where k not in ('logo_type','crest','crest_shape','mascot','personality','detail','typography','extra_wording','direction'))
 and b->>'logo_type' in ('mascot-wordmark','lettermark','wordmark','mascot','minimalist')
 and jsonb_typeof(b->'crest')='boolean'
 and (case when b->>'crest'='true' then b->>'crest_shape' in ('automatic','shield','round','diamond','hexagon','traditional') else b->'crest_shape'='null'::jsonb end)
 and jsonb_typeof(b->'mascot')='string' and char_length(b->>'mascot')<=240
 and (b->>'logo_type' in ('lettermark','wordmark') or char_length(btrim(b->>'mascot'))>0)
 and b->>'personality' in ('Aggressive','Powerful','Proud and courageous','Friendly but competitive','Traditional','AI Choice')
 and b->>'detail' in ('Highly detailed','Modern sporting illustration','Traditional heritage','Clean and simplified','AI Choice')
 and b->>'typography' in ('Bold sporting','Angular athletic','Traditional collegiate','Custom script','Modern clean','AI Choice')
 and jsonb_typeof(b->'extra_wording')='string' and char_length(b->>'extra_wording')<=36
 and jsonb_typeof(b->'direction')='string' and char_length(b->>'direction')<=300,false);
$$;
revoke all on function public.dfm_valid_design_brief(jsonb) from public,anon,authenticated;
create function public.dfm_design_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();s public.dfm_design_sessions;f public.dfm_franchises;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 select * into f from public.dfm_franchises where user_id=uid;
 select * into s from public.dfm_design_sessions where user_id=uid;
 return jsonb_build_object('used',coalesce(s.used,0),'brief',case when s.identity_revision=f.identity_revision then s.brief else null end);
end;$$;
create function public.dfm_design_save(p_brief jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();f public.dfm_franchises;s public.dfm_design_sessions;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 if not public.dfm_valid_design_brief(p_brief) then raise exception 'Invalid design brief';end if;
 select * into f from public.dfm_franchises where user_id=uid for update;
 if not found or f.launched_at is not null or f.approved_logo_id is not null or f.primary_name is null or f.secondary_name is null or f.abbreviation is null or f.primary_colour is null or f.secondary_colour is null then raise exception 'Complete unapproved identity first';end if;
 select * into s from public.dfm_design_sessions where user_id=uid for update;
 if found and s.used>0 and s.identity_revision=f.identity_revision and s.brief is distinct from p_brief then raise exception 'Design is locked for this generation cycle';end if;
 insert into public.dfm_design_sessions(user_id,identity_revision,brief) values(uid,f.identity_revision,p_brief)
 on conflict(user_id) do update set identity_revision=excluded.identity_revision,brief=excluded.brief,updated_at=now() returning * into s;
 return jsonb_build_object('used',s.used,'brief',s.brief);
end;$$;
create function public.dfm_design_reserve(p_user uuid,p_aal text) returns jsonb language plpgsql security definer set search_path='' as $$
declare f public.dfm_franchises;s public.dfm_design_sessions;
begin
 if not public.dfm_franchise_access(p_user,p_aal) then raise exception 'Authentication required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(67192028);
 select * into f from public.dfm_franchises where user_id=p_user for update;
 if not found or f.launched_at is not null or f.approved_logo_id is not null then raise exception 'Invalid franchise';end if;
 select * into s from public.dfm_design_sessions where user_id=p_user for update;
 if not found or s.identity_revision is distinct from f.identity_revision or not public.dfm_valid_design_brief(s.brief) then raise exception 'Save current design brief first';end if;
 if s.used>=3 then raise exception 'All three generations used; restart at franchise name';end if;
 if (select count(*) from public.dfm_design_sample_attempts where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=3 then raise exception 'Daily free preview limit reached';end if;
 update public.dfm_design_sessions set used=used+1,updated_at=now() where user_id=p_user returning * into s;
 insert into public.dfm_design_sample_attempts(user_id,cycle,slot) values(p_user,s.cycle,s.used);
 return jsonb_build_object('franchise',to_jsonb(f),'brief',s.brief,'slot',s.used);
end;$$;
create function public.dfm_design_restart() returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();f public.dfm_franchises;s public.dfm_design_sessions;
begin
 if uid is null or not public.dfm_franchise_access(uid,auth.jwt()->>'aal') then raise exception 'Authentication required' using errcode='42501';end if;
 select * into f from public.dfm_franchises where user_id=uid for update;
 if not found or f.launched_at is not null or f.approved_logo_id is not null then raise exception 'Cannot restart an approved franchise';end if;
 select * into s from public.dfm_design_sessions where user_id=uid for update;
 if not found or s.used<>3 then raise exception 'Restart available only after three attempts';end if;
 update public.dfm_franchises set primary_name=null,secondary_name=null,abbreviation=null,primary_colour=null,secondary_colour=null,tertiary_colour=null,accent_colour=null,identity_revision=gen_random_uuid(),approved_logo_id=null,home_ground_selected=false,updated_at=now() where user_id=uid;
 update public.dfm_design_sessions set cycle=gen_random_uuid(),identity_revision=null,brief=null,used=0,updated_at=now() where user_id=uid;
 return true;
end;$$;
revoke all on function public.dfm_design_state(),public.dfm_design_save(jsonb),public.dfm_design_reserve(uuid,text),public.dfm_design_restart() from public,anon,authenticated;
grant execute on function public.dfm_design_state(),public.dfm_design_save(jsonb),public.dfm_design_restart() to authenticated;
grant execute on function public.dfm_design_reserve(uuid,text) to service_role;
commit;
