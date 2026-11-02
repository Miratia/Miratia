import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

// Client Supabase pour les pages et les actions serveur.
// Il agit au nom de l'utilisateur connecté, donc la RLS s'applique.
export async function createClient() {
  const cookieStore = await cookies();
  // Supabase lit l'heure (Date.now()) pour vérifier si la session a expiré.
  // io() dit à Next.js de ne pas préparer la suite à l'avance : elle ne
  // s'exécute qu'au moment d'une vraie requête. Sans effet dans une action.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Une page ne peut pas écrire de cookies : proxy.ts s'en charge.
          }
        },
      },
    },
  );
}
