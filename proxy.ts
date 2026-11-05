import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const LOGIN_PATH = "/connexion";

// S'exécute avant chaque page : renouvelle la session Supabase,
// puis renvoie vers la page de connexion toute personne non connectée.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let cacheHeaders: Record<string, string> = {};

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
          cacheHeaders = headers;
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const onLoginPage = request.nextUrl.pathname === LOGIN_PATH;

  if (user && !onLoginPage) return response;
  if (!user && onLoginPage) return response;

  const url = request.nextUrl.clone();
  url.pathname = user ? "/" : LOGIN_PATH;
  url.search = "";

  // Une redirection garde les cookies de session éventuellement renouvelés.
  const redirect = NextResponse.redirect(url);
  response.cookies
    .getAll()
    .forEach((cookie) => redirect.cookies.set(cookie));
  Object.entries(cacheHeaders).forEach(([key, value]) =>
    redirect.headers.set(key, value),
  );
  return redirect;
}

// Exclus : fichiers techniques et publics, sans donnée personnelle. Le
// manifest et ses icônes sont téléchargés par le navigateur sans les cookies
// de connexion : redirigés vers /connexion, ils empêcheraient l'installation.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon-192.png|icon-512.png).*)",
  ],
};
