-- Étape 6 : rattrapage de la veille.
-- À exécuter une fois dans le SQL Editor : d'abord miratia-dev, puis miratia-prod.
-- (schema.sql contient déjà ces changements pour une base créée de zéro.)

-- 1. close_day ne compte plus que les tâches créées le jour clôturé ou avant
--    (jour à Maurice). Pour la clôture du soir, rien ne change ; pour la
--    veille ou un jour manqué, une tâche créée après n'y figure pas.
--    « create or replace » garde les droits déjà donnés.
create or replace function public.close_day(
  p_date date,
  p_closed_at timestamptz,
  p_done_task_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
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
end;
$$;

-- 2. Clôturer d'office, comme ratés, les jours de p_from à p_to jamais
--    clôturés (décision 5). L'appli choisit l'intervalle (option A de
--    l'étape 6). Chaque jour est une opération à part : un jour déjà clôturé
--    (par un autre onglet, par exemple) est simplement sauté.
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
