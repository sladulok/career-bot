import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { webhookHandler } from "gramio";
import { Hono } from "hono";
import { bot } from "../bot.ts";
import { config } from "../config.ts";
import { api } from "./api.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
/** Собранный миниапп: ../miniapp/dist относительно папки bot */
const miniappDist = path.resolve(here, "../../../miniapp/dist");
const miniappRoot = path.relative(process.cwd(), miniappDist);

const app = new Hono();

app.get("/", (c) => c.text("ok"));
app.get("/health", (c) => c.json({ ok: true }));

app.post(`/${config.BOT_TOKEN}`, webhookHandler(bot, "hono"));

app.route("/api", api);
app.onError((error, c) => {
	console.error("API error:", error);
	return c.json({ error: "Внутренняя ошибка сервера" }, 500);
});

if (existsSync(miniappDist)) {
	app.get("/app", (c) => c.redirect("/app/"));
	app.use(
		"/app/*",
		serveStatic({
			root: miniappRoot,
			rewriteRequestPath: (p) => p.replace(/^\/app/, ""),
		}),
	);
	// SPA: любые другие пути внутри /app отдают index.html
	app.get(
		"/app/*",
		serveStatic({ path: path.join(miniappRoot, "index.html") }),
	);
} else {
	console.warn(
		`Miniapp build not found at ${miniappDist} — run "npm run build" in miniapp/`,
	);
}

export const honoServer = serve({ fetch: app.fetch, port: config.PORT }, () =>
	console.log(`Listening on port ${config.PORT}`),
);
