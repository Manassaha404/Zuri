import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs"],
  outDir: "dist",
  noExternal: [
    "@repo/error",
    "@repo/services",
    "@repo/database",
    "@repo/logger",
    /^@repo\/redis/,
  ],
  external: ["bcrypt"],
  clean: true,
});
