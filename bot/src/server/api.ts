import { Hono } from "hono";
import { config } from "../config.ts";
import { extractResumeText, ResumeError } from "../services/resume.ts";
import {
	clearHistory,
	deleteResume,
	getResumeFile,
	getResumeMeta,
	getSettings,
	type SettingsInput,
	saveResume,
	saveSettings,
} from "../services/users.ts";
import { telegramAuth } from "./auth.ts";

const TEXT_FIELDS = [
	"targetRole",
	"experienceLevel",
	"location",
	"workFormat",
	"salaryExpectation",
	"about",
] as const;
const ANSWER_STYLES = ["short", "balanced", "detailed"];
const MAX_FIELD_LENGTH = 2000;

export const api = new Hono<{ Variables: { user: { id: number } } }>()
	.use("*", telegramAuth)
	.get("/me", async (c) => {
		const { id } = c.get("user");
		const [settings, resume] = await Promise.all([
			getSettings(id),
			getResumeMeta(id),
		]);
		return c.json({ settings, resume });
	})
	.put("/settings", async (c) => {
		const { id } = c.get("user");
		const body = (await c.req.json().catch(() => null)) as Record<
			string,
			unknown
		> | null;
		if (!body) return c.json({ error: "Некорректные данные" }, 400);

		const input: SettingsInput = {};
		for (const field of TEXT_FIELDS) {
			const value = body[field];
			if (value === undefined) continue;
			if (value !== null && typeof value !== "string")
				return c.json({ error: `Поле ${field} должно быть строкой` }, 400);
			input[field] = value ? value.trim().slice(0, MAX_FIELD_LENGTH) : null;
		}
		if (typeof body.answerStyle === "string") {
			if (!ANSWER_STYLES.includes(body.answerStyle))
				return c.json({ error: "Неизвестный стиль ответов" }, 400);
			input.answerStyle = body.answerStyle;
		}

		const settings = await saveSettings(id, input);
		return c.json({ settings });
	})
	.post("/resume", async (c) => {
		const { id } = c.get("user");
		const form = await c.req.parseBody();
		const file = form.file;
		if (!(file instanceof File))
			return c.json({ error: "Файл не передан" }, 400);
		if (file.size > config.RESUME_MAX_MB * 1024 * 1024)
			return c.json({ error: `Файл больше ${config.RESUME_MAX_MB} МБ` }, 400);

		const data = Buffer.from(await file.arrayBuffer());
		try {
			const { text, mimeType } = await extractResumeText(
				data,
				file.name,
				file.type,
			);
			await saveResume(id, { fileName: file.name, mimeType, data, text });
		} catch (error) {
			if (error instanceof ResumeError)
				return c.json({ error: error.message }, 400);
			throw error;
		}
		return c.json({ resume: await getResumeMeta(id) });
	})
	.get("/resume/file", async (c) => {
		const file = await getResumeFile(c.get("user").id);
		if (!file) return c.json({ error: "Резюме не загружено" }, 404);
		return c.body(new Uint8Array(file.data), 200, {
			"Content-Type": file.mimeType,
			"Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
		});
	})
	.delete("/resume", async (c) => {
		await deleteResume(c.get("user").id);
		return c.json({ ok: true });
	})
	.delete("/history", async (c) => {
		await clearHistory(c.get("user").id);
		return c.json({ ok: true });
	});
