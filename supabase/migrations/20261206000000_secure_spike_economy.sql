-- Spike Protocol: economy and progression protections
-- The client may only request runs, purchases and cosmetics. Rewards and records are committed server-side.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Move existing privileged RPC implementations out of the exposed public schema.
alter function public.claim_spike_name(text) set schema private;
alter function public.get_my_spike_name() set schema private;
alter function public.link_spike_playtime_to_account(uuid, uuid, text) set schema private;
alter function public.submit_spike_playtime(uuid, text, integer) set schema private;

-- A guest playtime row can only be linked when the signed-in account already owns that exact pseudo.
create or replace function private.link_spike_playtime_to_account(
  p_guest_player_id uuid,
  p_account_id uuid,
  p_player_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  guest_row public.playtime_leaderboard%rowtype;
  clean_name text := btrim(regexp_replace(coalesce(p_player_name, ''), '[[:space:]]+', ' ', 'g'));
begin
  if auth.uid() is null or auth.uid() <> p_account_id then raise exception 'Non autorisé'; end if;
  if p_guest_player_id is null or p_guest_player_id = p_account_id then return; end if;
  if not exists (
    select 1 from public.spike_player_names
    where user_id = auth.uid() and lower(player_name) = lower(clean_name)
  ) then return; end if;

  select * into guest_row
  from public.playtime_leaderboard
  where player_id = p_guest_player_id
  for update;

  if not found or clean_name = '' or lower(guest_row.player_name) <> lower(clean_name) then return; end if;
  if exists (select 1 from auth.users where id = p_guest_player_id) then return; end if;

  insert into public.playtime_leaderboard(player_id,player_name,total_seconds,updated_at)
  values(p_account_id,guest_row.player_name,guest_row.total_seconds,now())
  on conflict (player_id) do update
    set player_name=excluded.player_name,
        total_seconds=public.playtime_leaderboard.total_seconds+excluded.total_seconds,
        updated_at=now();

  delete from public.playtime_leaderboard where player_id=p_guest_player_id;
end;
$$;

-- XP curve helpers, kept outside the exposed API.
create or replace function private.spike_xp_for_next_level(p_level integer)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  anchors integer[][] := array[[1,100],[10,180],[11,200],[25,350],[26,400],[50,650],[51,700],[75,950],[76,1000],[100,1500]];
  safe_level integer := greatest(1, coalesce(p_level, 1));
  idx integer;
  start_level integer;
  end_level integer;
  start_cost integer;
  end_cost integer;
begin
  for idx in 1..array_length(anchors, 1) - 1 loop
    start_level := anchors[idx][1];
    start_cost := anchors[idx][2];
    end_level := anchors[idx + 1][1];
    end_cost := anchors[idx + 1][2];
    if safe_level <= end_level then
      return round(start_cost + (end_cost - start_cost)::numeric
        * (safe_level - start_level)::numeric / (end_level - start_level))::integer;
    end if;
  end loop;
  return 1500 + (safe_level - 100) * 30;
end;
$$;

create or replace function private.spike_level_for_xp(p_xp bigint)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  current_level integer := 1;
  remaining_xp bigint := greatest(0, coalesce(p_xp, 0));
  next_cost integer;
begin
  while current_level < 1000 loop
    next_cost := private.spike_xp_for_next_level(current_level);
    exit when remaining_xp < next_cost;
    remaining_xp := remaining_xp - next_cost;
    current_level := current_level + 1;
  end loop;
  return current_level;
end;
$$;

revoke all on function private.spike_xp_for_next_level(integer) from public, anon, authenticated;
revoke all on function private.spike_level_for_xp(bigint) from public, anon, authenticated;

-- Prevent direct client writes to progression, currency and inventory fields.
create or replace function public.guard_player_profile_economy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_write boolean :=
    coalesce(current_setting('spike.allow_economy_write', true), '') = 'on'
    or coalesce(current_setting('request.jwt.claim.role', true), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', '') = 'service_role';
begin
  new.profile := coalesce(new.profile, '{}'::jsonb);
  if allowed_write then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.profile := jsonb_set(new.profile, '{xp}', '0'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{credits}', '0'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{runs}', '0'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{totalShards}', '0'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{best}', '0'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{longestRun}', '0'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{unlockedAchievements}', '[]'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{unlockedSkins}', '["classic"]'::jsonb, true);
    new.profile := jsonb_set(new.profile, '{unlockedTrails}', '["comet"]'::jsonb, true);
  else
    new.profile := jsonb_set(new.profile, '{xp}', coalesce(old.profile->'xp', '0'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{credits}', coalesce(old.profile->'credits', '0'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{runs}', coalesce(old.profile->'runs', '0'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{totalShards}', coalesce(old.profile->'totalShards', '0'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{best}', coalesce(old.profile->'best', '0'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{longestRun}', coalesce(old.profile->'longestRun', '0'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{unlockedAchievements}', coalesce(old.profile->'unlockedAchievements', '[]'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{unlockedSkins}', coalesce(old.profile->'unlockedSkins', '["classic"]'::jsonb), true);
    new.profile := jsonb_set(new.profile, '{unlockedTrails}', coalesce(old.profile->'unlockedTrails', '["comet"]'::jsonb), true);
  end if;

  if not exists (
    select 1 from jsonb_array_elements_text(coalesce(new.profile->'unlockedSkins', '["classic"]'::jsonb)) as owned(item_id)
    where owned.item_id = coalesce(new.profile->>'equippedSkin', 'classic')
  ) then
    new.profile := jsonb_set(new.profile, '{equippedSkin}',
      case when tg_op = 'UPDATE' then coalesce(old.profile->'equippedSkin', '"classic"'::jsonb) else '"classic"'::jsonb end, true);
  end if;

  if not exists (
    select 1 from jsonb_array_elements_text(coalesce(new.profile->'unlockedTrails', '["comet"]'::jsonb)) as owned(item_id)
    where owned.item_id = coalesce(new.profile->>'equippedTrail', 'comet')
  ) then
    new.profile := jsonb_set(new.profile, '{equippedTrail}',
      case when tg_op = 'UPDATE' then coalesce(old.profile->'equippedTrail', '"comet"'::jsonb) else '"comet"'::jsonb end, true);
  end if;
  return new;
end;
$$;

revoke all on function public.guard_player_profile_economy() from public, anon, authenticated;
drop trigger if exists protect_player_profile_economy on public.player_profiles;
create trigger protect_player_profile_economy
before insert or update of profile on public.player_profiles
for each row execute function public.guard_player_profile_economy();

create table if not exists public.spike_run_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  score integer,
  shards integer,
  seconds integer
);
alter table public.spike_run_sessions enable row level security;
revoke all on public.spike_run_sessions from public, anon, authenticated;
create index if not exists spike_run_sessions_user_started_idx
  on public.spike_run_sessions(user_id, started_at desc);

create or replace function private.begin_spike_run()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_run_id uuid;
  recent_runs integer;
begin
  if auth.uid() is null then raise exception 'Connexion requise pour démarrer une partie.'; end if;

  delete from public.spike_run_sessions
  where started_at < now() - interval '1 day';

  -- A new attempt invalidates an abandoned unfinished attempt for this account.
  delete from public.spike_run_sessions
  where user_id = auth.uid() and completed_at is null;

  select count(*) into recent_runs
  from public.spike_run_sessions
  where user_id = auth.uid() and completed_at >= now() - interval '1 minute';
  if recent_runs >= 6 then raise exception 'Trop de tentatives rapprochées. Réessaie dans un instant.'; end if;

  insert into public.spike_run_sessions(user_id)
  values (auth.uid())
  returning id into new_run_id;
  return new_run_id;
end;
$$;

create or replace function private.finish_spike_run(
  p_run_id uuid,
  p_score integer,
  p_shards integer,
  p_seconds integer
)
returns table(xp_total bigint, credits_total bigint, xp_earned integer, credits_earned integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  run_row public.spike_run_sessions%rowtype;
  elapsed_seconds integer;
  safe_xp integer;
  safe_credits integer;
  old_profile jsonb;
  next_profile jsonb;
  next_xp bigint;
  next_credits bigint;
  next_runs bigint;
  next_shards bigint;
  next_best bigint;
  next_longest bigint;
  next_level integer;
  earned_achievements jsonb;
  merged_achievements jsonb;
  level_skins jsonb;
  achievement_skins jsonb;
  merged_skins jsonb;
  earned_trails jsonb;
  merged_trails jsonb;
begin
  if auth.uid() is null then raise exception 'Connexion requise pour valider une partie.'; end if;
  if p_run_id is null or p_score is null or p_shards is null or p_seconds is null then
    raise exception 'Résultat de partie incomplet.';
  end if;
  if p_score < 0 or p_score > 1000000 or p_shards < 0 or p_seconds < 1 or p_seconds > 3600 then
    raise exception 'Résultat de partie invalide.';
  end if;

  select * into run_row
  from public.spike_run_sessions
  where id = p_run_id and user_id = auth.uid()
  for update;
  if not found then raise exception 'Session de partie introuvable.'; end if;
  if run_row.completed_at is not null then raise exception 'Cette partie a déjà été validée.'; end if;

  elapsed_seconds := greatest(0, floor(extract(epoch from (now() - run_row.started_at)))::integer);
  if elapsed_seconds < 1 or elapsed_seconds > 3660 or p_seconds > elapsed_seconds + 5 then
    raise exception 'Durée de partie incohérente.';
  end if;
  if p_score > elapsed_seconds * 10 + 20 then
    raise exception 'Score incohérent avec la durée de la partie.';
  end if;
  if p_shards > floor(elapsed_seconds / 2.0)::integer + 2 then
    raise exception 'Nombre d’éclats incohérent avec la durée de la partie.';
  end if;

  update public.spike_run_sessions
  set completed_at = now(), score = p_score, shards = p_shards, seconds = p_seconds
  where id = p_run_id;

  safe_xp := floor(p_score * 1.5)::integer;
  safe_credits := floor(p_score * 2)::integer;

  insert into public.player_profiles(user_id, profile)
  values (auth.uid(), jsonb_build_object('xp', 0, 'credits', 0, 'runs', 0, 'totalShards', 0, 'best', 0, 'longestRun', 0, 'unlockedAchievements', '[]'::jsonb, 'unlockedSkins', '["classic"]'::jsonb, 'unlockedTrails', '["comet"]'::jsonb))
  on conflict (user_id) do nothing;

  select profile into old_profile
  from public.player_profiles
  where user_id = auth.uid()
  for update;
  old_profile := coalesce(old_profile, '{}'::jsonb);

  next_xp := greatest(0, coalesce((old_profile->>'xp')::bigint, 0)) + safe_xp;
  next_credits := greatest(0, coalesce((old_profile->>'credits')::bigint, 0)) + safe_credits;
  next_runs := greatest(0, coalesce((old_profile->>'runs')::bigint, 0)) + 1;
  next_shards := greatest(0, coalesce((old_profile->>'totalShards')::bigint, 0)) + p_shards;
  next_best := greatest(greatest(0, coalesce((old_profile->>'best')::bigint, 0)), p_score);
  next_longest := greatest(greatest(0, coalesce((old_profile->>'longestRun')::bigint, 0)), p_seconds);
  next_level := private.spike_level_for_xp(next_xp);

  select coalesce(jsonb_agg(to_jsonb(a.id)), '[]'::jsonb)
  into earned_achievements
  from (values
    ('first_run', next_runs >= 1),
    ('score_25', next_best >= 25),
    ('score_75', next_best >= 75),
    ('score_150', next_best >= 150),
    ('shard_hunter', next_shards >= 100),
    ('survivor', next_longest >= 180),
    ('ten_runs', next_runs >= 50),
    ('record_100', next_best >= 250),
    ('level_20', next_level >= 20),
    ('level_22', next_level >= 22),
    ('level_24', next_level >= 24),
    ('level_26', next_level >= 26),
    ('level_28', next_level >= 28),
    ('level_30', next_level >= 30),
    ('level_35', next_level >= 35),
    ('level_40', next_level >= 40),
    ('level_45', next_level >= 45),
    ('level_50', next_level >= 50),
    ('level_60', next_level >= 60),
    ('score_200', next_best >= 200),
    ('score_300', next_best >= 300),
    ('shards_250', next_shards >= 250),
    ('shards_500', next_shards >= 500),
    ('runs_100', next_runs >= 100),
    ('runs_250', next_runs >= 250),
    ('survive_300', next_longest >= 300),
    ('level_70', next_level >= 70),
    ('level_80', next_level >= 80),
    ('level_100', next_level >= 100)
  ) as a(id, achieved)
  where a.achieved;

  select coalesce(jsonb_agg(to_jsonb(x.item_id)), '[]'::jsonb)
  into merged_achievements
  from (
    select distinct item_id
    from (
      select jsonb_array_elements_text(coalesce(old_profile->'unlockedAchievements', '[]'::jsonb)) as item_id
      union all
      select jsonb_array_elements_text(earned_achievements) as item_id
    ) all_ids
  ) x;

  select coalesce(jsonb_agg(to_jsonb(s.id)), '[]'::jsonb)
  into level_skins
  from (values
    ('plasma',2),('toxic',3),('sunset',4),('ice',5),('void',6),('cobalt',7),('crimson',8),('sandstorm',9),('digital',10),('carbon',11),('royal',12),('hazard',13),('aurora',14),('obsidian',15),('titan',16),('eclipse',17),('inferno',18),('overdrive',19),('apex',20),('streakskin',22),('cybernova',24),('ionstorm',26),('phantomx',28),('radiant',30),('abyssal',35),('matrix',40),('novaedge',45),('paradox',50),('overclock',60)
  ) as s(id, required_level)
  where next_level >= s.required_level;

  select coalesce(jsonb_agg(to_jsonb(a.skin_id)), '[]'::jsonb)
  into achievement_skins
  from (values
    ('first_run','warborn'),('score_25','cobalt'),('score_75','inferno'),('score_150','spectral'),
    ('shard_hunter','headhunter'),('survivor','immortal'),('ten_runs','vanguard'),('record_100','apex'),
    ('level_20','overlord'),('level_22','streakskin'),('level_24','cybernova'),('level_26','ionstorm'),
    ('level_28','phantomx'),('level_30','radiant'),('level_35','abyssal'),('level_40','matrix'),
    ('level_45','novaedge'),('level_50','paradox'),('level_60','overclock'),('score_200','galaxy'),
    ('score_300','chromatic'),('shards_250','sunken'),('shards_500','singularity'),('runs_100','venomwave'),
    ('runs_250','bloodmoon'),('survive_300','frostbite'),('level_70','neonviper'),('level_80','hologram'),
    ('level_100','overclock')
  ) as a(achievement_id, skin_id)
  where merged_achievements ? a.achievement_id;

  select coalesce(jsonb_agg(to_jsonb(t.id)), '[]'::jsonb)
  into earned_trails
  from (values
    ('lightning',3),('glacier',5),('prism',7),('voltage',9),('stardust',11),('void',13),
    ('nebularush',15),('glitch',18),('arctic',21),('iontrail',24),('moonlight',27),
    ('streaktrail',6),('iontrail',12),('nebularush',18),('glacier',24),('voltage',30),
    ('spectraltrail',36),('quantum',42),('starfall',48)
  ) as t(id, required_level)
  where next_level >= t.required_level;

  select coalesce(jsonb_agg(to_jsonb(x.item_id)), '["classic"]'::jsonb)
  into merged_skins
  from (
    select distinct item_id
    from (
      select jsonb_array_elements_text(coalesce(old_profile->'unlockedSkins', '["classic"]'::jsonb)) as item_id
      union all select jsonb_array_elements_text(level_skins) as item_id
      union all select jsonb_array_elements_text(achievement_skins) as item_id
    ) all_skins
  ) x;

  select coalesce(jsonb_agg(to_jsonb(x.item_id)), '["comet"]'::jsonb)
  into merged_trails
  from (
    select distinct item_id
    from (
      select jsonb_array_elements_text(coalesce(old_profile->'unlockedTrails', '["comet"]'::jsonb)) as item_id
      union all select jsonb_array_elements_text(earned_trails) as item_id
    ) all_trails
  ) x;

  next_profile := jsonb_set(old_profile, '{xp}', to_jsonb(next_xp), true);
  next_profile := jsonb_set(next_profile, '{credits}', to_jsonb(next_credits), true);
  next_profile := jsonb_set(next_profile, '{runs}', to_jsonb(next_runs), true);
  next_profile := jsonb_set(next_profile, '{totalShards}', to_jsonb(next_shards), true);
  next_profile := jsonb_set(next_profile, '{best}', to_jsonb(next_best), true);
  next_profile := jsonb_set(next_profile, '{longestRun}', to_jsonb(next_longest), true);
  next_profile := jsonb_set(next_profile, '{unlockedAchievements}', merged_achievements, true);
  next_profile := jsonb_set(next_profile, '{unlockedSkins}', merged_skins, true);
  next_profile := jsonb_set(next_profile, '{unlockedTrails}', merged_trails, true);

  perform set_config('spike.allow_economy_write', 'on', true);
  update public.player_profiles
  set profile = next_profile, updated_at = now()
  where user_id = auth.uid()
  returning profile into next_profile;

  insert into public.leaderboard(player_id, player_name, best_score)
  select auth.uid(), player_name, p_score
  from public.spike_player_names
  where user_id = auth.uid()
  on conflict (player_id) do update
    set player_name = excluded.player_name,
        best_score = greatest(public.leaderboard.best_score, excluded.best_score),
        updated_at = now();

  return query select next_xp, next_credits, safe_xp, safe_credits;
end;
$$;

-- Server-side daily rotation and atomic purchase.
create or replace function private.purchase_spike_item(p_kind text, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_profile jsonb;
  item_price integer;
  is_owned boolean;
  day_number bigint := floor(extract(epoch from now()) * 1000 / 86400000)::bigint;
  seed bigint;
  i integer;
  j integer;
  tmp text;
  item_index integer;
  skin_pool text[] := array['nebula','prism','royalflare','deepsea','rosequartz','cyberpunk','goldrush','ghostwire','starlight','venomwave','frostbite','bloodmoon','neonviper','galaxy','chromatic','sunken','emberstorm','ultraviolet','hologram','singularity','arcticpulse','redshift','circuitgold','deepnova','toxicbyte','starlancer'];
  trail_pool text[] := array['rainbow','pinknova','blueflame','sunflare','pixelstorm','dragon','golden','cyberstream','sakura','blackhole','dreamwave','lavacosmic'];
begin
  if auth.uid() is null then raise exception 'Connexion requise pour acheter.'; end if;

  if p_kind = 'skin' then
    seed := mod(day_number::numeric + 2654435769, 4294967296)::bigint;
    for i in reverse array_length(skin_pool,1)..2 loop
      seed := mod(seed::numeric * 1664525 + 1013904223, 4294967296)::bigint;
      j := floor(seed::numeric * i / 4294967296)::integer + 1;
      tmp := skin_pool[i]; skin_pool[i] := skin_pool[j]; skin_pool[j] := tmp;
    end loop;
    item_index := array_position(skin_pool, p_item_id);
    if item_index is null or item_index > 3 then raise exception 'Cet objet ne fait pas partie de la sélection du jour.'; end if;
    item_price := case
      when p_item_id in ('singularity','hologram','galaxy','chromatic','nebula') then 1000
      when p_item_id in ('prism','royalflare','cyberpunk','goldrush','starlight','ultraviolet','ghostwire') then 900
      else 800
    end;
  elsif p_kind = 'trail' then
    seed := mod(day_number::numeric + 2135587861, 4294967296)::bigint;
    for i in reverse array_length(trail_pool,1)..2 loop
      seed := mod(seed::numeric * 1103515245 + 12345, 4294967296)::bigint;
      j := (seed % i)::integer + 1;
      tmp := trail_pool[i]; trail_pool[i] := trail_pool[j]; trail_pool[j] := tmp;
    end loop;
    item_index := array_position(trail_pool, p_item_id);
    if item_index is null or item_index > 3 then raise exception 'Cette traînée ne fait pas partie de la sélection du jour.'; end if;
    item_price := case item_index when 1 then 1000 when 2 then 850 else 700 end;
  else
    raise exception 'Type d’achat inconnu.';
  end if;

  insert into public.player_profiles(user_id, profile)
  values (auth.uid(), jsonb_build_object('xp',0,'credits',0,'runs',0,'totalShards',0,'best',0,'longestRun',0,'unlockedAchievements','[]'::jsonb,'unlockedSkins','["classic"]'::jsonb,'unlockedTrails','["comet"]'::jsonb))
  on conflict (user_id) do nothing;

  select profile into current_profile
  from public.player_profiles where user_id = auth.uid() for update;

  if p_kind = 'skin' then
    select exists(select 1 from jsonb_array_elements_text(coalesce(current_profile->'unlockedSkins','[]'::jsonb)) as items(item_id) where items.item_id = p_item_id) into is_owned;
  else
    select exists(select 1 from jsonb_array_elements_text(coalesce(current_profile->'unlockedTrails','[]'::jsonb)) as items(item_id) where items.item_id = p_item_id) into is_owned;
  end if;
  if is_owned then raise exception 'Cet objet est déjà débloqué.'; end if;
  if coalesce((current_profile->>'credits')::bigint, 0) < item_price then raise exception 'Pas assez de crédits.'; end if;

  perform set_config('spike.allow_economy_write', 'on', true);
  if p_kind = 'skin' then
    current_profile := jsonb_set(current_profile, '{unlockedSkins}', coalesce(current_profile->'unlockedSkins','["classic"]'::jsonb) || jsonb_build_array(p_item_id), true);
  else
    current_profile := jsonb_set(current_profile, '{unlockedTrails}', coalesce(current_profile->'unlockedTrails','["comet"]'::jsonb) || jsonb_build_array(p_item_id), true);
  end if;
  current_profile := jsonb_set(current_profile, '{credits}', to_jsonb((current_profile->>'credits')::bigint - item_price), true);

  update public.player_profiles set profile = current_profile, updated_at = now()
  where user_id = auth.uid()
  returning profile into current_profile;

  return current_profile;
end;
$$;

-- Cap time accumulation by real elapsed server time between submissions.
create or replace function private.submit_spike_playtime(
  p_player_id uuid,
  p_player_name text,
  p_seconds integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text := btrim(regexp_replace(coalesce(p_player_name, ''), '[[:space:]]+', ' ', 'g'));
  name_taken boolean;
  existing_row public.playtime_leaderboard%rowtype;
  elapsed_since_last integer;
  safe_seconds integer;
begin
  if auth.uid() is null or auth.uid() <> p_player_id then raise exception 'Connexion requise pour enregistrer le temps de jeu.'; end if;
  if exists (select 1 from public.spike_username_warnings where user_id=auth.uid() and status='pending') then
    raise exception 'Ton compte doit modifier son pseudo avant de jouer.';
  end if;
  if p_seconds is null or p_seconds < 1 or p_seconds > 3600 then raise exception 'Durée invalide'; end if;
  if clean_name is null or char_length(clean_name) < 2 or char_length(clean_name) > 18 then raise exception 'Pseudo invalide'; end if;
  if not exists (select 1 from public.spike_player_names where user_id=auth.uid() and lower(player_name)=lower(clean_name)) then
    raise exception 'Choisis ton pseudo de compte avant d’enregistrer ton temps.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(lower(clean_name), 0));
  select exists (
    select 1 from public.leaderboard where lower(player_name)=lower(clean_name) and player_id<>p_player_id
    union all
    select 1 from public.playtime_leaderboard where lower(player_name)=lower(clean_name) and player_id<>p_player_id
    union all
    select 1 from public.spike_player_names where lower(player_name)=lower(clean_name) and user_id<>p_player_id
  ) into name_taken;
  if name_taken then raise exception 'Ce pseudo est déjà utilisé. Choisis-en un autre.'; end if;

  select * into existing_row from public.playtime_leaderboard where player_id=p_player_id for update;
  if found then
    elapsed_since_last := greatest(0, floor(extract(epoch from (now()-existing_row.updated_at)))::integer);
    safe_seconds := least(p_seconds, elapsed_since_last);
    if safe_seconds < 1 then return; end if;
    update public.playtime_leaderboard
    set player_name=clean_name, total_seconds=total_seconds+safe_seconds, updated_at=now()
    where player_id=p_player_id;
  else
    safe_seconds := least(p_seconds, 35);
    insert into public.playtime_leaderboard(player_id,player_name,total_seconds)
    values(p_player_id,clean_name,safe_seconds);
  end if;
end;
$$;

-- Private implementation privileges. The private schema must remain absent from the Data API exposed-schema list.
revoke all on all functions in schema private from public, anon;
grant execute on function private.claim_spike_name(text) to authenticated;
grant execute on function private.get_my_spike_name() to authenticated;
grant execute on function private.link_spike_playtime_to_account(uuid,uuid,text) to authenticated;
grant execute on function private.submit_spike_playtime(uuid,text,integer) to authenticated;
grant execute on function private.begin_spike_run() to authenticated;
grant execute on function private.finish_spike_run(uuid,integer,integer,integer) to authenticated;
grant execute on function private.purchase_spike_item(text,text) to authenticated;

-- Public RPC wrappers are SECURITY INVOKER; privileged work remains in the non-exposed schema.
create or replace function public.claim_spike_name(p_player_name text)
returns text language sql security invoker set search_path = ''
as $$ select private.claim_spike_name(p_player_name); $$;
create or replace function public.get_my_spike_name()
returns text language sql security invoker set search_path = ''
as $$ select private.get_my_spike_name(); $$;
create or replace function public.link_spike_playtime_to_account(p_guest_player_id uuid,p_account_id uuid,p_player_name text)
returns void language sql security invoker set search_path = ''
as $$ select private.link_spike_playtime_to_account(p_guest_player_id,p_account_id,p_player_name); $$;
create or replace function public.submit_spike_playtime(p_player_id uuid,p_player_name text,p_seconds integer)
returns void language sql security invoker set search_path = ''
as $$ select private.submit_spike_playtime(p_player_id,p_player_name,p_seconds); $$;
create or replace function public.begin_spike_run()
returns uuid language sql security invoker set search_path = ''
as $$ select private.begin_spike_run(); $$;
create or replace function public.finish_spike_run(p_run_id uuid,p_score integer,p_shards integer,p_seconds integer)
returns table(xp_total bigint,credits_total bigint,xp_earned integer,credits_earned integer)
language sql security invoker set search_path = ''
as $$ select * from private.finish_spike_run(p_run_id,p_score,p_shards,p_seconds); $$;
create or replace function public.purchase_spike_item(p_kind text,p_item_id text)
returns jsonb language sql security invoker set search_path = ''
as $$ select private.purchase_spike_item(p_kind,p_item_id); $$;

revoke all on function public.claim_spike_name(text) from public, anon;
revoke all on function public.get_my_spike_name() from public, anon;
revoke all on function public.link_spike_playtime_to_account(uuid,uuid,text) from public, anon;
revoke all on function public.submit_spike_playtime(uuid,text,integer) from public, anon;
revoke all on function public.begin_spike_run() from public, anon;
revoke all on function public.finish_spike_run(uuid,integer,integer,integer) from public, anon;
revoke all on function public.purchase_spike_item(text,text) from public, anon;
grant execute on function public.claim_spike_name(text) to authenticated;
grant execute on function public.get_my_spike_name() to authenticated;
grant execute on function public.link_spike_playtime_to_account(uuid,uuid,text) to authenticated;
grant execute on function public.submit_spike_playtime(uuid,text,integer) to authenticated;
grant execute on function public.begin_spike_run() to authenticated;
grant execute on function public.finish_spike_run(uuid,integer,integer,integer) to authenticated;
grant execute on function public.purchase_spike_item(text,text) to authenticated;

-- The old direct score RPC is no longer a valid way to publish records.
revoke all on function public.submit_spike_score(uuid,text,integer) from public, anon, authenticated;

notify pgrst, 'reload schema';
