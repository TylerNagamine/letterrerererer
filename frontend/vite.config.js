import { defineConfig } from "vite";
import wails from "@wailsio/runtime/plugins/vite";
import solidPlugin from "vite-plugin-solid";
import devtools from "solid-devtools/vite";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [wails("./bindings"), devtools(), solidPlugin()],
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: [
          "import",
          "color-functions",
          "global-builtin",
          "if-function",
        ],
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["node_modules/@testing-library/jest-dom/vitest"],
    // if you have few tests, try commenting this
    // out to improve performance:
    isolate: false,
  },
  build: {
    target: "esnext",
  },
  resolve: {
    conditions: ["development", "browser"],
  },
});
