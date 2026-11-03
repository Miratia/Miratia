-- Étape 7 : tâches hebdo.
-- À exécuter une fois dans le SQL Editor : d'abord miratia-dev, puis miratia-prod.
-- (schema.sql contient déjà ces changements pour une base créée de zéro.)

-- close_day reçoit un paramètre de plus : les coches hebdo. On supprime
-- l'ancienne version (3 paramètres) pour qu'il n'en reste qu'une.
-- close_missed_days l'appelle avec 3 paramètres : le 4e prend sa valeur par
-- défaut (null), donc rien à changer de ce côté.
drop function public.close_day(date, timestamptz, uuid[]);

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
