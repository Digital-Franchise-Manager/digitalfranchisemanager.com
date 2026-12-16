-- Expand the franchise logo brief to support the seven approved logo directions.
begin;
create or replace function public.dfm_valid_design_brief(b jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(
  jsonb_typeof(b)='object'
  and b ?& array['logo_type','lettering_type','crest','crest_shape','mascot','personality','detail','typography','extra_wording','direction']
  and not exists(
   select 1 from jsonb_object_keys(case when jsonb_typeof(b)='object' then b else '{}'::jsonb end) k
   where k not in ('logo_type','lettering_type','crest','crest_shape','mascot','personality','detail','typography','extra_wording','direction')
  )
  and b->>'logo_type' in ('mascot','mascot-typography','lettermark-numerical','geographical','minimalist','crested','dynamic')
  and (case when b->>'logo_type'='crested'
    then b->'crest'='true'::jsonb and b->>'crest_shape' in ('flat-top','round-top','round-cutout-top-corners','square-cutout-top-corners','classic-shield','angular-shield','circular','hexagonal','diamond','traditional')
    else b->'crest'='false'::jsonb and b->'crest_shape'='null'::jsonb end)
  and (case when b->>'logo_type'='lettermark-numerical'
    then b->>'lettering_type' in ('initials','numerical','abbreviation')
    else b->'lettering_type'='null'::jsonb end)
  and jsonb_typeof(b->'mascot')='string' and char_length(b->>'mascot')<=240
  and (b->>'logo_type' not in ('mascot','mascot-typography','dynamic') or char_length(btrim(b->>'mascot'))>0)
  and b->>'personality' in ('Aggressive','Powerful','Proud and courageous','Friendly but competitive','Traditional','AI Choice')
  and b->>'detail' in ('Highly detailed','Modern sporting illustration','Traditional heritage','Clean and simplified','AI Choice')
  and b->>'typography' in ('Bold sporting','Angular athletic','Traditional collegiate','Custom script','Modern clean','AI Choice')
  and jsonb_typeof(b->'extra_wording')='string' and char_length(b->>'extra_wording')<=36
  and jsonb_typeof(b->'direction')='string' and char_length(b->>'direction')<=300,
 false);
$$;
commit;
