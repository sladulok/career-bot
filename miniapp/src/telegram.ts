/** Минимальные типы для window.Telegram.WebApp (скрипт telegram-web-app.js подключён в index.html) */
interface TelegramWebApp {
	initData: string;
	initDataUnsafe: { user?: { first_name?: string } };
	colorScheme: "light" | "dark";
	ready(): void;
	expand(): void;
	showConfirm(message: string, callback: (ok: boolean) => void): void;
	HapticFeedback?: { notificationOccurred(type: "success" | "error" | "warning"): void };
}

declare global {
	interface Window {
		Telegram?: { WebApp: TelegramWebApp };
	}
}

export const tg = window.Telegram?.WebApp;
/** Внутри Telegram initData не пустая; в обычном браузере — пустая */
export const insideTelegram = Boolean(tg?.initData);

export function confirm(message: string) {
	return new Promise<boolean>((resolve) => {
		if (tg?.showConfirm) tg.showConfirm(message, resolve);
		else resolve(window.confirm(message));
	});
}

export function haptic(type: "success" | "error") {
	tg?.HapticFeedback?.notificationOccurred(type);
}
