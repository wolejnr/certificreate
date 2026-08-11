import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Vitest does not read `paths` from tsconfig.json, so the `@/*` alias has to be
 *  mirrored here or any module importing `@/...` fails to resolve under test. */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
});
