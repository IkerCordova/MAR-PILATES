import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL se define al publicar (p. ej. https://dominio-del-estudio.mx).
// Sin ella no se emiten canonical, og:url ni sitemap, para no apuntar a un dominio equivocado.
const site = process.env.SITE_URL;
// BASE_PATH solo hace falta si el sitio vive en una subcarpeta, como en GitHub Pages (/MAR-PILATES).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  integrations: site ? [sitemap({ filter: (p) => p.endsWith('/') })] : [],
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
