"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(
  _previous: string | null,
  formData: FormData,
): Promise<string | null> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  // Message volontairement vague : il ne révèle pas si l'e-mail existe.
  if (error) return "E-mail ou mot de passe incorrect.";

  // Signale au dashboard de jouer l'accueil animé (étape 11). La valeur
  // change à chaque connexion : un retour arrière ne le rejoue pas.
  redirect(`/?bienvenue=${crypto.randomUUID()}`);
}
