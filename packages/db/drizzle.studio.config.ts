import { defineConfig } from 'drizzle-kit';

/** `drizzle.config.ts` for the studio's own database: its tables, and its `./studio-migrations`. */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/studio.ts',
  out: './drizzle-draft-studio',
});
