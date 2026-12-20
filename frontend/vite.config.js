import react from "@vitejs/plugin-react";
export default {
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/recharts/") || id.includes("/d3-")) return "charts";
          if (id.includes("/framer-motion/")) return "motion";
          if (id.includes("/react-dom/") || id.includes("/react/"))
            return "react";
        },
      },
    },
  },
  test: { environment: "jsdom" },
};
