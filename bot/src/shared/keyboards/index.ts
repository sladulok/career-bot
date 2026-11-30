import { InlineKeyboard } from "gramio";
import { config } from "../../config.ts";

export const MINIAPP_URL = `${config.API_URL}/app/`;

export const cabinetKeyboard = new InlineKeyboard().webApp(
	"Открыть личный кабинет",
	MINIAPP_URL,
);
