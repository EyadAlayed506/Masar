import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The API has no CORS, so the dev server forwards API calls to it and the
// frontend only ever uses relative URLs (same origin as the page).
const API = "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/auth": API,
      "/applications": API,
    },
  },
});
