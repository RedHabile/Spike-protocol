-- Progression économique validée par Supabase.
-- Les valeurs XP/crédits existantes sont conservées. Les clients ne peuvent plus les modifier directement.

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
revoke all on public.spike_run_sessions from anon, authenticated;

create or replace function public.guard_player_profile_economy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_write boolean := coalesce(current_setting('spike.allow_economy_write', true), '') = 'on'
    or coalesce(auth.role(), '') = 'service_role';
begin
  if allowed_write then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.profile := jsonb_set(
      jsonb_set(new.profile, '{xp}', '0'::jsonb, true),
      '{credits}', '0'::jsonb, true
    );
  else
    new.profile := jsonb_set(
      jsonb_set(new.profile, '{xp}', coalesce(old.profile->'xp', '0'::jsonb), true),
      '{credits}', coalesce(old.profile->'credits', '0'::jsonb), true
    );
  end if;
  return new;
end;
$$;

drop trigger if exists protect_player_profile_economy on public.player_profiles;
create trigger protect_player_profile_economy
before insert or update of profile on public.player_profiles
for each row execute function public.guard_player_profile_economy();

create or replace function public.begin_spike_run()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_run_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise pour démarrer une partie.';
  end if;

  insert into public.spike_run_sessions(user_id)
  values (auth.uid())
  returning id into new_run_id;

  return new_run_id;
end;
$$;

create or replace function public.finish_spike_run(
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
  updated_profile jsonb;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise pour valider une partie.';
  end if;
  if p_run_id is null or p_score is null or p_shards is null or p_seconds is null then
    raise exception 'Résultat de partie incomplet.';
  end if;
  if p_score < 0 or p_score > 1000000 or p_shards < 0 or p_seconds < 0 or p_seconds > 3600 then
    raise exception 'Résultat de partie invalide.';
  end if;

  select * into run_row
  from public.spike_run_sessions
  where id = p_run_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Session de partie introuvable.';
  end if;
  if run_row.completed_at is not null then
    raise exception 'Cette partie a déjà été validée.';
  end if;

  elapsed_seconds := greatest(0, floor(extract(epoch from (now() - run_row.started_at)))::integer);
  if elapsed_seconds > 3660 or p_seconds > elapsed_seconds + 5 then
    raise exception 'Durée de partie incohérente.';
  end if;
  if p_score > greatest(30, elapsed_seconds * 10 + 20) then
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
  values (auth.uid(), jsonb_build_object('xp', 0, 'credits', 0))
  on conflict (user_id) do nothing;

  perform set_config('spike.allow_economy_write', 'on', true);

  update public.player_profiles
  set profile = jsonb_set(
    jsonb_set(
      profile,
      '{xp}',
      to_jsonb(greatest(0, coalesce((profile->>'xp')::bigint, 0)) + safe_xp),
      true
    ),
    '{credits}',
    to_jsonb(greatest(0, coalesce((profile->>'credits')::bigint, 0)) + safe_credits),
    true
  ),
  updated_at = now()
  where user_id = auth.uid()
  returning profile into updated_profile;

  insert into public.leaderboard(player_id, player_name, best_score)
  select auth.uid(), player_name, p_score
  from public.spike_player_names
  where user_id = auth.uid()
  on conflict (player_id) do update
    set player_name = excluded.player_name,
        best_score = greatest(public.leaderboard.best_score, excluded.best_score),
        updated_at = now();

  return query select
    coalesce((updated_profile->>'xp')::bigint, 0),
    coalesce((updated_profile->>'credits')::bigint, 0),
    safe_xp,
    safe_credits;
end;
$;

-- Le classement n'accepte plus de score librement fourni hors d'une partie validée.
revoke all on function public.submit_spike_score(uuid, text, integer) from public, anon, authenticated;

revoke all on function public.begin_spike_run() from public, anon;
revoke all on function public.finish_spike_run(uuid, integer, integer, integer) from public, anon;
grant execute on function public.begin_spike_run() to authenticated;
grant execute on function public.finish_spike_run(uuid, integer, integer, integer) to authenticated;
