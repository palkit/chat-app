import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import process from "node:process";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const devBackend = env.DEV_BACKEND_URL || "http://127.0.0.1:5001";

  return {
    plugins: [react()],
    define: {
      "import.meta.env.BACKEND_URL": JSON.stringify(env.BACKEND_URL || ""),
    },
    server: {
      host: true,
      proxy: {
        "/api": { target: devBackend, changeOrigin: true },
        "/socket.io": { target: devBackend, changeOrigin: true, ws: true },
      },
    },
  };
});
