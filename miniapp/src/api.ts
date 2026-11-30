import { tg } from "./telegram.ts";

export interface Settings {
	targetRole: string | null;
	experienceLevel: string | null;
	location: string | null;
	workFormat: string | null;
	salaryExpectation: string | null;
	answerStyle: string;
	about: string | null;
}

export interface ResumeMeta {
	fileName: string;
	mimeType: string;
	size: number;
	uploadedAt: string;
	textLength: number;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
	const response = await fetch(`/api${path}`, {
		...init,
		headers: { ...init.headers, Authorization: `tma ${tg?.initData ?? ""}` },
	});
	const data = await response.json().catch(() => ({}));
	if (!response.ok) throw new Error(data.error ?? `Ошибка ${response.status}`);
	return data as T;
}

export const api = {
	me: () => request<{ settings: Settings | null; resume: ResumeMeta | null }>("/me"),
	saveSettings: (settings: Partial<Settings>) =>
		request<{ settings: Settings }>("/settings", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(settings),
		}),
	uploadResume: (file: File) => {
		const form = new FormData();
		form.append("file", file);
		return request<{ resume: ResumeMeta }>("/resume", { method: "POST", body: form });
	},
	deleteResume: () => request<{ ok: true }>("/resume", { method: "DELETE" }),
	clearHistory: () => request<{ ok: true }>("/history", { method: "DELETE" }),
	downloadResume: async (fileName: string) => {
		const response = await fetch("/api/resume/file", {
			headers: { Authorization: `tma ${tg?.initData ?? ""}` },
		});
		if (!response.ok) throw new Error("Не удалось скачать файл");
		const url = URL.createObjectURL(await response.blob());
		const link = document.createElement("a");
		link.href = url;
		link.download = fileName;
		link.click();
		URL.revokeObjectURL(url);
	},
};
