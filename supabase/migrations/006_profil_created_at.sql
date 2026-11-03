-- profiles.created_at : plus de now() en base.
-- À exécuter une fois dans le SQL Editor : d'abord miratia-dev, puis miratia-prod.
-- (schema.sql contient déjà ces changements pour une base créée de zéro.)
--
-- Le profil est créé par la base (déclencheur ci-dessous) quand le compte est
-- créé dans l'interface Supabase : aucun code de l'appli ne tourne à ce
-- moment-là, getNow() ne peut donc pas servir. On copie l'heure de création
-- du compte, déjà enregistrée par Supabase dans auth.users.created_at.
-- Les profils existants gardent leur date.

alter table public.profiles alter column created_at drop default;

-- « create or replace » garde les droits déjà réglés (exécution interdite à
-- public, anon et authenticated) et le déclencheur on_auth_user_created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, created_at) values (new.id, new.created_at);
  return new;
end;
$$;
