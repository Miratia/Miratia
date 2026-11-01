"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const MAX_NAME_LENGTH = 40;

export async function saveDisplayName(
  _previous: string | null,
  formData: FormData,
): Promise<string | null> {
  const name = String(formData.get("name") ?? "").trim();

  if (name.length < 1 || name.length > MAX_NAME_LENGTH) {
    return `Ton nom doit faire entre 1 et ${MAX_NAME_LENGTH} caractères.`;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name })
    .eq("id", user.id);

  if (error) return "L'enregistrement a échoué. Réessaie.";

  revalidatePath("/");
  return null;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
