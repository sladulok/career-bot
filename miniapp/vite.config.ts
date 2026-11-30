import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Миниапп раздаётся ботом по адресу /app/, API — /api
export default defineConfig({
	base: "/app/",
	plugins: [react()],
	server: {
		proxy: { "/api": "http://localhost:3000" },
	},
});
