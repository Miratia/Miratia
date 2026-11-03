-- Étape 8b : enregistrement du bilan de la semaine.
-- À exécuter une fois dans le SQL Editor : d'abord miratia-dev, puis miratia-prod.
-- (schema.sql contient déjà ces changements pour une base créée de zéro.)

-- 1. L'heure du bilan vient de l'appli (getNow()), jamais de now() en base,
--    pour que la date simulée de l'étape 9 s'applique aussi ici.
alter table public.weekly_reports alter column created_at drop default;

-- 2. Enregistrer le bilan ET ajouter ses points au profil, en une seule
--    opération : soit les deux, soit rien. Si un bilan existe déjà pour cette
--    semaine, la règle d'unicité (user_id, week_start) fait tout échouer :
--    pas de double comptage.
--    Les scores sont calculés par l'appli (lib/report.ts, fonction testée).
--    Réservée à service_role, utilisée uniquement côté serveur : le
--    navigateur ne peut écrire ni les points ni les bilans (décision 21).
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
