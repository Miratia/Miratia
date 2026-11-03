import path from "node:path";
import { defineConfig } from "vitest/config";

// Configuration des tests automatiques (npm test).
export default defineConfig({
  resolve: {
    // Même raccourci que dans tsconfig.json : "@/lib/…" = dossier lib du projet.
    alias: { "@": path.resolve(import.meta.dirname) },
  },
  test: {
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**"],
  },
});
