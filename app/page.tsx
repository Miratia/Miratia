import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { NameForm } from "./name-form";

// Lit la session : doit rester derrière <Suspense>, car cette partie
// dépend de la personne connectée et ne peut pas être préparée à l'avance.
async function Greeting() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Seconde vérification, en plus de proxy.ts.
  if (!user) redirect("/connexion");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  if (!profile.display_name) return <NameForm />;

  return (
    <h1 className="text-4xl font-semibold">Bonjour {profile.display_name}</h1>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4">
      <Suspense fallback={<p>Chargement…</p>}>
        <Greeting />
      </Suspense>
      <Link href="/taches" className="underline">
        Mes tâches
      </Link>
      <form action={signOut}>
        <button type="submit" className="underline">
          Se déconnecter
        </button>
      </form>
    </main>
  );
}
