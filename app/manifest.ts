import type { MetadataRoute } from "next";

// Rend Miratia installable sur l'écran d'accueil d'Android (étape 13).
// Servi à l'adresse /manifest.webmanifest. Pas de service worker ni de mode
// hors ligne : hors périmètre.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Miratia",
    short_name: "Miratia",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0a20",
    theme_color: "#0d0a20",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        // La norme accepte plusieurs usages séparés par une espace, mais le
        // type de Next n'en prévoit qu'un : d'où la conversion.
        purpose: "any maskable" as "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any maskable" as "any",
      },
    ],
  };
}
