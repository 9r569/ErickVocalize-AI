import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Use the repository's hardened SSR entry wrapper.
    server: { entry: "server" },
  },
});
