import { splitMessage } from "@gramio/split";
import { Composer } from "gramio";
import { config } from "../config.ts";
import { composer } from "../plugins/index.ts";
import {
	AssistantUnavailableError,
	generateReply,
} from "../services/claude.ts";
import { extractResumeText, ResumeError } from "../services/resume.ts";
import { addMessage, saveResume, upsertUser } from "../services/users.ts";
import { cabinetKeyboard } from "../shared/keyboards/index.ts";

/** Держит статус «печатает…», пока идёт генерация ответа */
function keepTyping(send: () => Promise<unknown>) {
	send().catch(() => {});
	const timer = setInterval(() => send().catch(() => {}), 4500);
	return () => clearInterval(timer);
}

export const chatComposer = new Composer()
	.extend(composer)
	// Резюме, присланное файлом прямо в чат
	.on("message", async (context, next) => {
		const document = context.document;
		if (!document || !context.from) return next();

		await upsertUser(context.from);
		const fileName = document.fileName ?? "resume";
		if ((document.fileSize ?? 0) > config.RESUME_MAX_MB * 1024 * 1024)
			return context.send(
				`Файл больше ${config.RESUME_MAX_MB} МБ. Пришлите версию поменьше.`,
			);

		try {
			const data = Buffer.from(await context.download());
			const { text, mimeType } = await extractResumeText(
				data,
				fileName,
				document.mimeType,
			);
			await saveResume(context.from.id, { fileName, mimeType, data, text });
			return context.send(
				`Резюме «${fileName}» сохранено (${text.length} символов текста). Теперь можно спросить, например: «Что улучшить в моём резюме?»`,
				{ reply_markup: cabinetKeyboard },
			);
		} catch (error) {
			if (error instanceof ResumeError) return context.send(error.message);
			console.error("Resume upload failed:", error);
			return context.send("Не получилось обработать файл. Попробуйте ещё раз.");
		}
	})
	// Обычный текст — диалог с ассистентом
	.on("message", async (context, next) => {
		const text = context.text;
		if (!text || !context.from || text.startsWith("/")) return next();

		const user = context.from;
		await upsertUser(user);
		await addMessage(user.id, "user", text);

		const stopTyping = keepTyping(() => context.sendChatAction("typing"));
		try {
			const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
			const reply = await generateReply(user.id, name || null);
			await addMessage(user.id, "assistant", reply);
			stopTyping();
			await splitMessage(reply, (part) => context.send(part));
		} catch (error) {
			stopTyping();
			if (error instanceof AssistantUnavailableError)
				return context.send(error.message);
			console.error("Claude request failed:", error);
			return context.send(
				"Не получилось получить ответ от ИИ. Попробуйте ещё раз через минуту.",
			);
		}
	});
