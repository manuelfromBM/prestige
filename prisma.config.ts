import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // Las migraciones usan la conexión directa de Neon: el pooler (-pooler) no soporta el
  // advisory lock de Prisma Migrate. La app sigue usando DATABASE_URL con pooler.
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"]?.replace("-pooler.", "."),
  },
});
