import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import { Suspense } from "react";
import { SimulatedDateBanner } from "./dev/simulated-date-banner";
import "./globals.css";

// Police variable : un seul fichier contient toutes les graisses.
// On utilise 400, 600 et 800.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Miratia",
  description: "Suivi d'habitudes gamifié",
};

// Couleur de la barre du navigateur et de l'appli installée.
export const viewport: Viewport = {
  themeColor: "#0d0a20",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${sora.variable} dark h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {/* Fond flou : trois taches fixes, décoratives. */}
        <div aria-hidden="true" className="backdrop">
          <div className="blob blob-violet" />
          <div className="blob blob-pink" />
          <div className="blob blob-blue" />
        </div>
        {/* Date simulée (étape 9) : en développement seulement. */}
        <Suspense fallback={null}>
          <SimulatedDateBanner />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
