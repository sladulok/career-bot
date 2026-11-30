import env from "env-var";

export const config = {
	NODE_ENV: env
		.get("NODE_ENV")
		.default("development")
		.asEnum(["production", "test", "development"]),
	/** Токен бота от @BotFather */
	BOT_TOKEN: env.get("BOT_TOKEN").required().asString(),
	PORT: env.get("PORT").default(3000).asPortNumber(),
	/** Публичный адрес сервиса. На Render подставляется автоматически из RENDER_EXTERNAL_URL */
	API_URL: env
		.get("API_URL")
		.default(
			env
				.get("RENDER_EXTERNAL_URL")
				.default("http://localhost:3000")
				.asString(),
		)
		.asString(),
	DATABASE_URL: env.get("DATABASE_URL").required().asString(),
	/** Размер пула соединений с БД */
	DB_POOL_MAX: env.get("DB_POOL_MAX").default(10).asIntPositive(),
	/** Ключ Anthropic API. Без него бот работает, но вместо ответов ИИ пишет, что ключ не задан */
	ANTHROPIC_API_KEY: env.get("ANTHROPIC_API_KEY").asString(),
	/** Модель Claude для ответов в чате */
	CLAUDE_MODEL: env.get("CLAUDE_MODEL").default("claude-opus-5-5").asString(),
	/** Сколько последних сообщений истории передавать модели */
	HISTORY_LIMIT: env.get("HISTORY_LIMIT").default(30).asIntPositive(),
	/** Максимальный размер файла резюме, МБ */
	RESUME_MAX_MB: env.get("RESUME_MAX_MB").default(10).asIntPositive(),
};
