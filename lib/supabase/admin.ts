// Client Supabase avec la clé service_role : il contourne la RLS.
// Sert UNIQUEMENT à enregistrer le bilan et ses points (lib/bilan.ts).
//
// "server-only" : si un fichier destiné au navigateur importe ce fichier,
// même par erreur, Next.js refuse de construire le site. La clé ne peut donc
// pas fuiter vers le navigateur.
import "server-only";

import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  // Pas de préfixe NEXT_PUBLIC_ : Next.js ne l'envoie jamais au navigateur.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Variable SUPABASE_SERVICE_ROLE_KEY manquante.");

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    // Pas de session ni de cookies : ce client n'agit pour personne en
    // particulier.
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
