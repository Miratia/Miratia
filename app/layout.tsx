import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { SimulatedDateBanner } from "./dev/simulated-date-banner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Miratia",
  description: "Suivi d'habitudes gamifié",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Date simulée (étape 9) : en développement seulement. */}
        <Suspense fallback={null}>
          <SimulatedDateBanner />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
