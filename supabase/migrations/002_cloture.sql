-- Étape 5 : clôture du soir.
-- À exécuter une fois dans le SQL Editor : d'abord miratia-dev, puis miratia-prod.
-- (schema.sql contient déjà ces changements pour une base créée de zéro.)

-- 1. L'heure de clôture vient de l'appli (getNow()), jamais de now() en base,
--    pour que la date simulée de l'étape 9 s'applique aussi ici.
alter table public.day_closings alter column closed_at drop default;

-- 2. Clôturer une journée en une seule opération (transaction) :
--    soit tout est enregistré, soit rien.
--    - p_date : la date du jour, donnée par getToday() ;
--    - p_closed_at : l'heure de clôture, donnée par getNow() ;
--    - p_done_task_ids : les tâches cochées.
--    Les tâches et leurs poids sont lus ici, dans la base : le navigateur ne
--    peut pas envoyer un faux poids. Toute tâche quotidienne active non cochée
--    reçoit une ligne done = false.
--    security invoker : la fonction agit avec les droits de l'utilisateur
--    connecté, donc la RLS s'applique comme pour une écriture normale.
create function public.close_day(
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
    and t.active;
end;
$$;

-- Par défaut, tout le monde peut exécuter une fonction : on le réserve
-- aux utilisateurs connectés.
revoke execute on function public.close_day(date, timestamptz, uuid[])
  from public, anon;
grant execute on function public.close_day(date, timestamptz, uuid[])
  to authenticated;
