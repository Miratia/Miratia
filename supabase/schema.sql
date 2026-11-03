-- Miratia : schéma de la base de données.
-- À exécuter une seule fois, dans le SQL Editor de chaque projet Supabase
-- (miratia-dev et miratia-prod), avant de créer le compte.

-- ---------------------------------------------------------------------------
-- 1. Les six tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Vide jusqu'à la première connexion, où l'appli demande le nom.
  display_name text check (char_length(btrim(display_name)) between 1 and 40),
  total_points integer not null default 0 check (total_points >= 0),
  -- Pas de valeur par défaut : copiée de auth.users.created_at par
  -- handle_new_user (section 4).
  created_at timestamptz not null
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  description text
    constraint tasks_description_length check (char_length(description) <= 200),
  weight integer not null check (weight >= 1),
  type text not null check (type in ('daily', 'weekly')),
  active boolean not null default true,
  -- Pas de valeur par défaut : l'appli la fournit avec getToday(),
  -- pour que la date simulée de l'étape 9 s'applique aussi ici.
  created_at timestamptz not null
);

create table public.daily_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  date date not null,
  done boolean not null,
  weight integer not null check (weight >= 1),
  unique (task_id, date)
);

create table public.day_closings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  -- Pas de valeur par défaut : l'appli la fournit avec getNow().
  closed_at timestamptz not null,
  unique (user_id, date)
);

create table public.weekly_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  -- Toujours un lundi.
  week_start date not null check (extract(isodow from week_start) = 1),
  done boolean not null default false,
  -- Vide jusqu'à la clôture du dimanche (décision 24).
  weight integer check (weight >= 1),
  unique (task_id, week_start)
);

create table public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Toujours un lundi.
  week_start date not null check (extract(isodow from week_start) = 1),
  daily_score numeric not null check (daily_score between 0 and 100),
  weekly_score numeric not null check (weekly_score between 0 and 100),
  total_score integer not null check (total_score between 0 and 100),
  details jsonb not null,
  -- Pas de valeur par défaut : l'appli la fournit avec getNow().
  created_at timestamptz not null,
  unique (user_id, week_start)
);

-- ---------------------------------------------------------------------------
-- 2. RLS : chacun ne voit et ne modifie que ses lignes
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.daily_checks enable row level security;
alter table public.day_closings enable row level security;
alter table public.weekly_checks enable row level security;
alter table public.weekly_reports enable row level security;

create policy "profil : lecture" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profil : modification" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "tâches : lecture" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tâches : création" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tâches : modification" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "coches du jour : lecture" on public.daily_checks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "coches du jour : création" on public.daily_checks
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "clôtures : lecture" on public.day_closings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "clôtures : création" on public.day_closings
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "coches hebdo : lecture" on public.weekly_checks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "coches hebdo : création" on public.weekly_checks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "coches hebdo : modification" on public.weekly_checks
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "bilans : lecture" on public.weekly_reports
  for select to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- 3. Droits : ce que l'utilisateur connecté peut faire sur chaque table
-- ---------------------------------------------------------------------------
-- La RLS dit QUELLES LIGNES sont accessibles. Les droits ci-dessous disent
-- QUELLES ACTIONS et quelles colonnes le sont. Sans droit, pas d'accès.

revoke all on
  public.profiles, public.tasks, public.daily_checks,
  public.day_closings, public.weekly_checks, public.weekly_reports
from anon, authenticated;

-- Seul display_name est modifiable : total_points ne l'est pas (décision 21).
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Pas de droit sur type (décision 6). Pas de suppression : on archive.
grant select, insert on public.tasks to authenticated;
grant update (name, description, weight, active) on public.tasks to authenticated;

-- Une journée clôturée est figée (décision 3) : ni modification ni suppression.
grant select, insert on public.daily_checks to authenticated;
grant select, insert on public.day_closings to authenticated;

grant select, insert on public.weekly_checks to authenticated;
grant update (done, weight) on public.weekly_checks to authenticated;

-- Les bilans sont écrits uniquement côté serveur (décision 21).
grant select on public.weekly_reports to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Création automatique du profil avec le compte
-- ---------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Le compte est créé dans l'interface Supabase, hors de l'appli : getNow()
  -- ne peut pas servir. On copie l'heure de création du compte.
  insert into public.profiles (id, created_at) values (new.id, new.created_at);
  return new;
end;
$$;

-- Cette fonction n'est utilisée que par le déclencheur ci-dessous.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 5. Clôture d'une journée, en une seule opération (étape 5)
-- ---------------------------------------------------------------------------
-- Soit tout est enregistré, soit rien. Les tâches et leurs poids sont lus
-- dans la base : le navigateur ne peut pas envoyer un faux poids. Toute tâche
-- quotidienne active non cochée reçoit une ligne done = false. Seules comptent
-- les tâches créées le jour clôturé ou avant (jour à Maurice, étape 6).
-- security invoker : agit avec les droits de l'utilisateur connecté (RLS).
--
-- p_weekly_done_ids :
--   - null : la partie « Voir la semaine » n'a pas été ouverte, on ne touche
--     pas aux coches hebdo (et « Passer » envoie null : décision 11) ;
--   - une liste : les hebdo cochées ; les autres hebdo actives sont décochées.
-- Le dimanche, chaque hebdo active reçoit son poids, et une ligne done = false
-- si elle n'en avait pas (décision 24). Une hebdo archivée avant n'a pas de
-- poids : elle sortira du calcul du bilan (décision 1).
create function public.close_day(
  p_date date,
  p_closed_at timestamptz,
  p_done_task_ids uuid[],
  p_weekly_done_ids uuid[] default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  -- Le lundi de la semaine du jour clôturé (isodow : 1 = lundi, 7 = dimanche).
  -- Simple calcul sur le calendrier : ne lit pas l'horloge.
  v_week_start date := p_date - (extract(isodow from p_date)::int - 1);
begin
  -- En premier : si la journée est déjà clôturée, la règle d'unicité
  -- (user_id, date) fait échouer toute l'opération.
  insert into public.day_closings (user_id, date, closed_at)
  values (auth.uid(), p_date, p_closed_at);

  insert into public.daily_checks (user_id, task_id, date, done, weight)
  select
    t.user_id,
    t.id,
    p_date,
    coalesce(t.id = any (p_done_task_ids), false),
    t.weight
  from public.tasks t
  where t.user_id = auth.uid()
    and t.type = 'daily'
    and t.active
    -- Conversion d'un horodatage en jour de Maurice : ne lit pas l'horloge.
    and (t.created_at at time zone 'Indian/Mauritius')::date <= p_date;

  -- Coches hebdo, seulement si la partie « Voir la semaine » était ouverte.
  if p_weekly_done_ids is not null then
    insert into public.weekly_checks (user_id, task_id, week_start, done)
    select
      t.user_id,
      t.id,
      v_week_start,
      coalesce(t.id = any (p_weekly_done_ids), false)
    from public.tasks t
    where t.user_id = auth.uid()
      and t.type = 'weekly'
      and t.active
      and (t.created_at at time zone 'Indian/Mauritius')::date <= p_date
    on conflict (task_id, week_start) do update set done = excluded.done;
  end if;

  -- Dimanche : poids de chaque hebdo active ; une hebdo sans ligne reçoit
  -- done = false, une hebdo déjà cochée le reste (décisions 2 et 24).
  if extract(isodow from p_date) = 7 then
    insert into public.weekly_checks (user_id, task_id, week_start, done, weight)
    select t.user_id, t.id, v_week_start, false, t.weight
    from public.tasks t
    where t.user_id = auth.uid()
      and t.type = 'weekly'
      and t.active
      and (t.created_at at time zone 'Indian/Mauritius')::date <= p_date
    on conflict (task_id, week_start) do update set weight = excluded.weight;
  end if;
end;
$$;

revoke execute on function public.close_day(date, timestamptz, uuid[], uuid[])
  from public, anon;
grant execute on function public.close_day(date, timestamptz, uuid[], uuid[])
  to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Clôture d'office des jours manqués, comme ratés (étape 6, décision 5)
-- ---------------------------------------------------------------------------
-- L'appli choisit l'intervalle. Chaque jour est une opération à part : un
-- jour déjà clôturé est simplement sauté.

create function public.close_missed_days(
  p_from date,
  p_to date,
  p_closed_at timestamptz
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  d date := p_from;
begin
  while d <= p_to loop
    begin
      perform public.close_day(d, p_closed_at, '{}');
    exception when unique_violation then
      -- Déjà clôturé : rien à faire pour ce jour.
      null;
    end;
    d := d + 1;
  end loop;
end;
$$;

revoke execute on function public.close_missed_days(date, date, timestamptz)
  from public, anon;
grant execute on function public.close_missed_days(date, date, timestamptz)
  to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Enregistrement du bilan et ajout des points (étape 8b)
-- ---------------------------------------------------------------------------
-- Les deux en une seule opération. Un second bilan pour la même semaine est
-- refusé par la règle d'unicité. Les scores viennent de lib/report.ts.
-- Réservée à service_role, utilisée uniquement côté serveur (décision 21).

create function public.apply_weekly_report(
  p_user_id uuid,
  p_week_start date,
  p_daily_score numeric,
  p_weekly_score numeric,
  p_total_score integer,
  p_details jsonb,
  p_created_at timestamptz
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.weekly_reports
    (user_id, week_start, daily_score, weekly_score, total_score, details, created_at)
  values
    (p_user_id, p_week_start, p_daily_score, p_weekly_score, p_total_score,
     p_details, p_created_at);

  update public.profiles
  set total_points = total_points + p_total_score
  where id = p_user_id;

  if not found then
    raise exception 'Profil introuvable : %', p_user_id;
  end if;
end;
$$;

revoke execute on function public.apply_weekly_report(
  uuid, date, numeric, numeric, integer, jsonb, timestamptz
) from public, anon, authenticated;
grant execute on function public.apply_weekly_report(
  uuid, date, numeric, numeric, integer, jsonb, timestamptz
) to service_role;
