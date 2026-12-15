-- Apply after franchise_onboarding.sql. Private, server-owned logo assets and registry.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('dfm-franchise-logos','dfm-franchise-logos',false,20000000,array['image/png'])
on conflict(id) do nothing;
-- No client-facing storage policies: only the protected server signs owner-scoped objects.
create policy dfm_logo_no_client_storage on storage.objects as restrictive for all to anon,authenticated
using(bucket_id<>'dfm-franchise-logos') with check(bucket_id<>'dfm-franchise-logos');
create table public.dfm_logo_attempts(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 identity_revision uuid not null,
 style text not null check(style in ('modern-sporting','traditional-crest','minimalist')),
 status text not null default 'pending' check(status in ('pending','accepted','rejected','failed')),
 created_at timestamptz not null default now()
);
create index dfm_logo_attempts_user on public.dfm_logo_attempts(user_id,created_at);
create table public.dfm_logo_candidates(
 id uuid primary key references public.dfm_logo_attempts(id),
 user_id uuid not null,
 identity_revision uuid not null,
 style text not null check(style in ('modern-sporting','traditional-crest','minimalist')),
 sha256 text not null unique check(sha256 ~ '^[0-9a-f]{64}$'),
 pixel_sha256 text not null unique check(pixel_sha256 ~ '^[0-9a-f]{64}$'),
 visual_hash bit(64) not null,
 shape_hash bit(64) not null,
 created_at timestamptz not null default now()
);
-- Retain accepted fingerprints even if a franchise/account is later deleted.
-- No personal contact information is stored here.
alter table public.dfm_logo_attempts enable row level security;
alter table public.dfm_logo_candidates enable row level security;
revoke all on public.dfm_logo_attempts,public.dfm_logo_candidates from public,anon,authenticated;
grant select,insert,update on public.dfm_logo_attempts to service_role;
grant select,insert on public.dfm_logo_candidates to service_role;
alter table public.dfm_franchises add constraint dfm_franchise_logo_fk foreign key(approved_logo_id) references public.dfm_logo_candidates(id);
create unique index dfm_franchise_unique_logo on public.dfm_franchises(approved_logo_id) where approved_logo_id is not null;
create function public.dfm_logo_reserve(p_user uuid,p_aal text,p_style text) returns jsonb language plpgsql security definer set search_path='' as $$
declare f public.dfm_franchises; attempt uuid;
begin
 if not public.dfm_franchise_access(p_user,p_aal) then raise exception 'Authentication required' using errcode='42501';end if;
 if p_style not in ('modern-sporting','traditional-crest','minimalist') then raise exception 'Invalid style';end if;
 -- One global lock makes both per-account and global spend caps atomic.
 perform pg_advisory_xact_lock(67192026);
 select * into f from public.dfm_franchises where user_id=p_user for update;
 if not found or f.launched_at is not null or f.security_choice is null or f.primary_name is null or f.secondary_name is null or f.abbreviation is null or f.primary_colour is null or f.secondary_colour is null then raise exception 'Complete franchise identity first';end if;
 if (select count(*) from public.dfm_logo_attempts where user_id=p_user)>=5 then raise exception 'Generation quota reached';end if;
 if (select count(*) from public.dfm_logo_attempts where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC')>=20 then raise exception 'Daily generation limit reached';end if;
 if exists(select 1 from public.dfm_logo_attempts where user_id=p_user and status='pending' and created_at>now()-interval '10 minutes') then raise exception 'Generation already in progress';end if;
 insert into public.dfm_logo_attempts(user_id,identity_revision,style) values(p_user,f.identity_revision,p_style) returning id into attempt;
 return jsonb_build_object('id',attempt,'franchise',to_jsonb(f));
end;$$;
create function public.dfm_logo_record(p_user uuid,p_aal text,p_attempt uuid,p_sha text,p_pixels text,p_visual bit(64),p_shape bit(64)) returns boolean language plpgsql security definer set search_path='' as $$
declare a public.dfm_logo_attempts;f public.dfm_franchises;
begin
 if not public.dfm_franchise_access(p_user,p_aal) then raise exception 'Authentication required' using errcode='42501';end if;
 perform pg_advisory_xact_lock(67192027);
 select * into a from public.dfm_logo_attempts where id=p_attempt and user_id=p_user and status='pending' for update;
 if not found then raise exception 'Invalid generation attempt';end if;
 select * into f from public.dfm_franchises where user_id=p_user for update;
 if not found or f.identity_revision<>a.identity_revision or f.launched_at is not null then
  update public.dfm_logo_attempts set status='rejected' where id=a.id;return false;
 end if;
 -- Exact file, normalized pixels, and close visual+silhouette fingerprints.
 -- Similarity is a conservative filter, not a mathematical guarantee of originality.
 if exists(select 1 from public.dfm_logo_candidates c where c.sha256=p_sha or c.pixel_sha256=p_pixels
 or (bit_count(c.visual_hash # p_visual)<=8 and bit_count(c.shape_hash # p_shape)<=12)) then
  update public.dfm_logo_attempts set status='rejected' where id=a.id;return false;
 end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='dfm-franchise-logos' and o.name=p_user::text||'/'||p_attempt::text||'/source.png') then raise exception 'Missing source artwork';end if;
 insert into public.dfm_logo_candidates(id,user_id,identity_revision,style,sha256,pixel_sha256,visual_hash,shape_hash)
 values(a.id,p_user,a.identity_revision,a.style,p_sha,p_pixels,p_visual,p_shape);
 update public.dfm_logo_attempts set status='accepted' where id=a.id;
 return true;
end;$$;
create function public.dfm_logo_approve(p_user uuid,p_aal text,p_candidate uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare f public.dfm_franchises;prefix text;
begin
 if not public.dfm_franchise_access(p_user,p_aal) then raise exception 'Authentication required' using errcode='42501';end if;
 select * into f from public.dfm_franchises where user_id=p_user for update;
 if not found or f.launched_at is not null or not exists(select 1 from public.dfm_logo_candidates c where c.id=p_candidate and c.user_id=p_user and c.identity_revision=f.identity_revision) then raise exception 'Invalid candidate';end if;
 prefix:=p_user::text||'/'||p_candidate::text||'/';
 if (select count(*) from storage.objects o where o.bucket_id='dfm-franchise-logos' and o.name in (prefix||'main_logo.png',prefix||'banner_logo.png',prefix||'story_logo.png',prefix||'icon_logo.png'))<>4 then raise exception 'Incomplete logo package';end if;
 update public.dfm_franchises set approved_logo_id=p_candidate,updated_at=now() where user_id=p_user;
 return true;
end;$$;
create function public.dfm_logo_launch(p_user uuid,p_aal text,p_candidate uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare f public.dfm_franchises;prefix text;
begin
 if not public.dfm_franchise_access(p_user,p_aal) then raise exception 'Authentication required' using errcode='42501';end if;
 select * into f from public.dfm_franchises where user_id=p_user for update;
 if not found or f.approved_logo_id is distinct from p_candidate or p_candidate is null or not exists(select 1 from public.dfm_logo_candidates c where c.id=p_candidate and c.user_id=p_user and c.identity_revision=f.identity_revision) then raise exception 'Approve a current logo package first';end if;
 prefix:=p_user::text||'/'||p_candidate::text||'/';
 if (select count(*) from storage.objects o where o.bucket_id='dfm-franchise-logos' and o.name in (prefix||'main_logo.png',prefix||'banner_logo.png',prefix||'story_logo.png',prefix||'icon_logo.png'))<>4 then raise exception 'Incomplete logo package';end if;
 update public.dfm_franchises set launched_at=coalesce(launched_at,now()),updated_at=now() where user_id=p_user;
 return true;
end;$$;
revoke all on function public.dfm_logo_reserve(uuid,text,text),public.dfm_logo_record(uuid,text,uuid,text,text,bit,bit),public.dfm_logo_approve(uuid,text,uuid),public.dfm_logo_launch(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.dfm_logo_reserve(uuid,text,text),public.dfm_logo_record(uuid,text,uuid,text,text,bit,bit),public.dfm_logo_approve(uuid,text,uuid),public.dfm_logo_launch(uuid,text,uuid) to service_role;
commit;
