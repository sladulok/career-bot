import { createHmac, timingSafeEqual } from "node:crypto";
import { createMiddleware } from "hono/factory";
import { config } from "../config.ts";
import { type TelegramUserLike, upsertUser } from "../services/users.ts";

const MAX_AGE_SECONDS = 24 * 60 * 60;

interface RawTelegramUser {
	id: number;
	first_name?: string;
	last_name?: string;
	username?: string;
	language_code?: string;
}

/**
 * Проверяет initData миниаппа по алгоритму Telegram:
 * secret = HMAC_SHA256("WebAppData", bot_token), hash = HMAC_SHA256(secret, data_check_string).
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function validateInitData(
	initData: string,
	botToken: string,
): TelegramUserLike | null {
	const params = new URLSearchParams(initData);
	const hash = params.get("hash");
	if (!hash) return null;
	params.delete("hash");

	const dataCheckString = [...params.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([key, value]) => `${key}=${value}`)
		.join("\n");

	const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
	const expected = createHmac("sha256", secret)
		.update(dataCheckString)
		.digest();
	const actual = Buffer.from(hash, "hex");
	if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
		return null;

	const authDate = Number(params.get("auth_date"));
	if (!authDate || Date.now() / 1000 - authDate > MAX_AGE_SECONDS) return null;

	const rawUser = params.get("user");
	if (!rawUser) return null;
	const user = JSON.parse(rawUser) as RawTelegramUser;
	return {
		id: user.id,
		firstName: user.first_name,
		lastName: user.last_name,
		username: user.username,
		languageCode: user.language_code,
	};
}

/** Заголовок: `Authorization: tma <initData>` */
export const telegramAuth = createMiddleware<{
	Variables: { user: TelegramUserLike };
}>(async (c, next) => {
	const header = c.req.header("authorization") ?? "";
	const [scheme, initData] = header.split(" ");
	const user =
		scheme === "tma" && initData
			? validateInitData(initData, config.BOT_TOKEN)
			: null;
	if (!user) return c.json({ error: "Откройте кабинет из Telegram" }, 401);
	await upsertUser(user);
	c.set("user", user);
	await next();
});
