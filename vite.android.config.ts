import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: { tsconfigPaths: true },
  base: "/assets/www/",
  build: {
    outDir: "android/app/src/main/assets/www",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL("./android.html", import.meta.url)),
      },
    },
  },
});
