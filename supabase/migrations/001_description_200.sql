-- Étape 3 : la description d'une tâche fait au plus 200 caractères.
-- À exécuter une fois dans le SQL Editor : d'abord miratia-dev, puis miratia-prod.
-- (schema.sql contient déjà cette règle pour une base créée de zéro.)

alter table public.tasks
  add constraint tasks_description_length
  check (char_length(description) <= 200);
