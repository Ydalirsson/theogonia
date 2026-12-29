// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// SITE_URL und BASE_PATH setzt der GitHub-Pages-Workflow (actions/configure-pages).
// Lokal bleiben sie leer, die Seite läuft dann unter "/".
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || undefined,
  // Die Entwicklerleiste von Astro am unteren Rand; im fertigen Build gibt es sie ohnehin nicht.
  devToolbar: { enabled: false },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
