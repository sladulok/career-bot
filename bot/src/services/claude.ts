import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.ts";
import { BASE_SYSTEM_PROMPT, buildUserContext } from "../prompts/system.ts";
import { getHistory, getResumeText, getSettings } from "./users.ts";

const client = config.ANTHROPIC_API_KEY
	? new Anthropic({ apiKey: config.ANTHROPIC_API_KEY })
	: null;

export class AssistantUnavailableError extends Error {}

/**
 * Генерирует ответ ассистента. Новое сообщение пользователя уже должно быть
 * сохранено в историю — оно придёт последним элементом getHistory().
 */
export async function generateReply(userId: number, name: string | null) {
	if (!client)
		throw new AssistantUnavailableError(
			"ИИ пока не подключён: в настройках сервиса не задан ANTHROPIC_API_KEY.",
		);

	const [settings, resume, history] = await Promise.all([
		getSettings(userId),
		getResumeText(userId),
		getHistory(userId, config.HISTORY_LIMIT),
	]);

	// API требует, чтобы диалог начинался с сообщения пользователя
	while (history.length && history[0]?.role !== "user") history.shift();

	const messages: Anthropic.Beta.BetaMessageParam[] = history.map((m) => ({
		role: m.role,
		content: m.content,
	}));

	const response = await client.beta.messages.create({
		model: config.CLAUDE_MODEL,
		max_tokens: 16000,
		// Чат: низкое усилие — быстрее и дешевле, качества для диалога хватает
		output_config: { effort: "low" },
		// Если модель откажется отвечать по соображениям безопасности, API сам повторит запрос на запасной модели
		betas: ["server-side-fallback-2026-07-01"],
		fallbacks: "default",
		system: [
			{
				type: "text",
				text: BASE_SYSTEM_PROMPT,
				cache_control: { type: "ephemeral" },
			},
			{
				type: "text",
				text: buildUserContext({ name, settings, resume }),
				cache_control: { type: "ephemeral" },
			},
		],
		messages,
	});

	if (response.stop_reason === "refusal")
		return "Не могу помочь с этим запросом. Попробуйте сформулировать иначе.";

	const text = response.content
		.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
		.map((b) => b.text)
		.join("\n")
		.trim();

	return text || "Не получилось сформулировать ответ. Попробуйте ещё раз.";
}
