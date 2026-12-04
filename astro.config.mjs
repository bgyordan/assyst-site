import { defineConfig } from 'astro/config';
import hideEmails from './scripts/hide-emails.mjs';

export default defineConfig({
  site: 'https://assyst.bg',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [hideEmails()],
});
