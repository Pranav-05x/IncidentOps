import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default {
  build: {
    rollupOptions: { output: { manualChunks: { charts: ["recharts"] } } },
  },
  plugins: [react(), tailwind()],
  server: { port: 5173, strictPort: true },
};
