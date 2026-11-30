import { Bot } from "gramio";
import { config } from "./config.ts";
import { chatComposer } from "./handlers/chat.ts";
import { startComposer } from "./handlers/start.ts";
import { composer } from "./plugins/index.ts";
import { MINIAPP_URL } from "./shared/keyboards/index.ts";

export const bot = new Bot(config.BOT_TOKEN)
	.extend(composer)
	.extend(startComposer)
	.extend(chatComposer)
	.onStart(async ({ info }) => {
		console.log(`✨ Bot ${info.username} was started!`);
		// Кнопка «Кабинет» слева от поля ввода и список команд
		await Promise.all([
			bot.api.setChatMenuButton({
				menu_button: {
					type: "web_app",
					text: "Кабинет",
					web_app: { url: MINIAPP_URL },
				},
			}),
			bot.api.setMyCommands({
				commands: [
					{ command: "start", description: "Начать" },
					{
						command: "cabinet",
						description: "Личный кабинет: резюме и настройки",
					},
					{ command: "reset", description: "Очистить историю диалога" },
				],
			}),
		]).catch((error) => console.error("Failed to set menu button:", error));
	});
