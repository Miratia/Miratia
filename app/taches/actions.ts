"use server";

// Actions serveur : elles tournent sur le serveur quand un formulaire est
// envoyé. Tout est revérifié ici, car le navigateur peut être contourné.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNow } from "@/lib/dates";
import { redirectIfPending } from "@/lib/pending";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  WEIGHT_MIN,
  type ActionResult,
  type TaskType,
} from "./rules";

type TaskFields = { name: string; description: string | null; weight: number };

// Lit et vérifie nom, description et poids. Renvoie un message d'erreur
// si un champ est invalide.
function readFields(formData: FormData): TaskFields | string {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const weightText = String(formData.get("weight") ?? "").trim();

  if (name.length < 1 || name.length > NAME_MAX) {
    return `Le nom doit faire entre 1 et ${NAME_MAX} caractères.`;
  }
  if (description.length > DESCRIPTION_MAX) {
    return `La description doit faire au plus ${DESCRIPTION_MAX} caractères.`;
  }
  // Uniquement des chiffres : refuse "2.5", "-1", "abc"…
  const weight = Number(weightText);
  if (!/^\d+$/.test(weightText) || !Number.isSafeInteger(weight) || weight < WEIGHT_MIN) {
    return `Le poids doit être un nombre entier, au moins ${WEIGHT_MIN}.`;
  }

  return { name, description: description || null, weight };
}

// Vérifie la connexion dans chaque action, en plus de proxy.ts. Puis enregistre
// les jours manqués et renvoie vers le rattrapage s'il est en attente : aucune
// modification avant (décisions 4 et 5).
async function getUserClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  await redirectIfPending(supabase, user.id);
  return { supabase, user };
}

export async function createTask(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const fields = readFields(formData);
  if (typeof fields === "string") return fields;

  const type = formData.get("type");
  if (type !== "daily" && type !== "weekly") {
    return "Choisis un type : quotidienne ou hebdo.";
  }

  const { supabase, user } = await getUserClient();
  const { error } = await supabase.from("tasks").insert({
    ...fields,
    type: type satisfies TaskType,
    user_id: user.id,
    created_at: getNow().toISOString(),
  });

  if (error) return "La création a échoué. Réessaie.";

  revalidatePath("/taches");
  return null;
}

export async function updateTask(
  taskId: string,
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const fields = readFields(formData);
  if (typeof fields === "string") return fields;

  const { supabase } = await getUserClient();
  // Le type n'est pas modifiable (décision 6) : il n'est pas envoyé.
  // Une tâche archivée ne se modifie plus : on filtre sur active.
  const { data, error } = await supabase
    .from("tasks")
    .update(fields)
    .eq("id", taskId)
    .eq("active", true)
    .select("id");

  if (error || data.length === 0) return "La modification a échoué. Réessaie.";

  revalidatePath("/taches");
  return null;
}

// L'id de la tâche suffit : l'état précédent et le formulaire, ajoutés
// automatiquement par React, ne servent pas ici.
export async function archiveTask(taskId: string): Promise<ActionResult> {
  const { supabase } = await getUserClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ active: false })
    .eq("id", taskId)
    .eq("active", true)
    .select("id");

  if (error || data.length === 0) return "L'archivage a échoué. Réessaie.";

  revalidatePath("/taches");
  return null;
}
