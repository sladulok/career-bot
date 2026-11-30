import { Composer } from "gramio";
import { composer } from "../plugins/index.ts";
import { clearHistory, upsertUser } from "../services/users.ts";
import { cabinetKeyboard } from "../shared/keyboards/index.ts";

export const startComposer = new Composer()
	.extend(composer)
	.command("start", async (context) => {
		if (context.from) await upsertUser(context.from, context.args ?? undefined);
		return context.send(
			[
				"Привет! Я карьерный ассистент.",
				"",
				"Пишите мне обычным текстом: помогу улучшить резюме, написать сопроводительное письмо, подготовиться к собеседованию или разобрать вакансию.",
				"",
				"В личном кабинете можно загрузить резюме и рассказать, какую работу вы ищете, — тогда я не буду переспрашивать очевидное. Резюме можно и просто прислать файлом в этот чат.",
			].join("\n"),
			{ reply_markup: cabinetKeyboard },
		);
	})
	.command("cabinet", (context) =>
		context.send("Личный кабинет: настройки и резюме.", {
			reply_markup: cabinetKeyboard,
		}),
	)
	.command("reset", async (context) => {
		if (context.from) await clearHistory(context.from.id);
		return context.send(
			"Историю диалога очистила. Резюме и настройки остались на месте.",
		);
	});
