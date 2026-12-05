import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/db-init.ts"],
  format: ["cjs"],
  outDir: "dist",
  noExternal: [
    "@repo/trpc",
    "@repo/error",
    "@repo/services",
    "@repo/database",
    "@repo/logger",
    /^@repo\/redis/,
  ],
  external: ["bcrypt", "pdf-parse", "mupdf"],
  clean: true,
});
