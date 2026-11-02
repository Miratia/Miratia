// Règles d'une tâche, partagées entre le formulaire (navigateur) et les
// actions serveur. Les mêmes limites existent dans supabase/schema.sql.

export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 200;
export const WEIGHT_MIN = 1;

export type TaskType = "daily" | "weekly";

export type Task = {
  id: string;
  name: string;
  description: string | null;
  weight: number;
  type: TaskType;
};

// Ce que renvoie une action : un message d'erreur, ou null si tout va bien.
export type ActionResult = string | null;
