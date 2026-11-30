import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { type ResumeMeta, type Settings, api } from "./api.ts";
import { confirm, haptic, insideTelegram, tg } from "./telegram.ts";

const EMPTY: Settings = {
	targetRole: "",
	experienceLevel: "",
	location: "",
	workFormat: "",
	salaryExpectation: "",
	answerStyle: "balanced",
	about: "",
};

const LEVELS = ["", "Стажёр / без опыта", "Junior", "Middle", "Senior", "Lead / руководитель"];
const FORMATS = ["", "Офис", "Гибрид", "Удалённо", "Любой"];
const STYLES = [
	{ value: "short", label: "Коротко" },
	{ value: "balanced", label: "Сбалансированно" },
	{ value: "detailed", label: "Подробно" },
];

function formatSize(bytes: number) {
	return bytes < 1024 * 1024
		? `${Math.max(1, Math.round(bytes / 1024))} КБ`
		: `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

export default function App() {
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [form, setForm] = useState<Settings>(EMPTY);
	const [saved, setSaved] = useState<Settings>(EMPTY);
	const [resume, setResume] = useState<ResumeMeta | null>(null);
	const [busy, setBusy] = useState<"save" | "upload" | null>(null);
	const fileInput = useRef<HTMLInputElement>(null);

	useEffect(() => {
		tg?.ready();
		tg?.expand();
		if (!insideTelegram) {
			setLoading(false);
			return;
		}
		api
			.me()
			.then(({ settings, resume }) => {
				const merged = normalize(settings);
				setForm(merged);
				setSaved(merged);
				setResume(resume);
			})
			.catch((e: Error) => setError(e.message))
			.finally(() => setLoading(false));
	}, []);

	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(null), 2500);
		return () => clearTimeout(timer);
	}, [notice]);

	const dirty = JSON.stringify(form) !== JSON.stringify(saved);

	function update<K extends keyof Settings>(key: K) {
		return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
			setForm((prev) => ({ ...prev, [key]: event.target.value }));
	}

	async function save() {
		setBusy("save");
		setError(null);
		try {
			const { settings } = await api.saveSettings(form);
			const merged = normalize(settings);
			setForm(merged);
			setSaved(merged);
			setNotice("Настройки сохранены");
			haptic("success");
		} catch (e) {
			setError((e as Error).message);
			haptic("error");
		} finally {
			setBusy(null);
		}
	}

	async function upload(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		setBusy("upload");
		setError(null);
		try {
			const { resume } = await api.uploadResume(file);
			setResume(resume);
			setNotice("Резюме загружено");
			haptic("success");
		} catch (e) {
			setError((e as Error).message);
			haptic("error");
		} finally {
			setBusy(null);
		}
	}

	async function removeResume() {
		if (!(await confirm("Удалить загруженное резюме?"))) return;
		try {
			await api.deleteResume();
			setResume(null);
			setNotice("Резюме удалено");
		} catch (e) {
			setError((e as Error).message);
		}
	}

	async function download() {
		if (!resume) return;
		try {
			await api.downloadResume(resume.fileName);
		} catch (e) {
			setError((e as Error).message);
		}
	}

	async function clearHistory() {
		if (!(await confirm("Очистить историю переписки с ботом? Резюме и настройки останутся."))) return;
		try {
			await api.clearHistory();
			setNotice("История очищена");
		} catch (e) {
			setError((e as Error).message);
		}
	}

	if (loading) return <div className="center muted">Загрузка…</div>;

	if (!insideTelegram)
		return (
			<div className="center">
				<h1>Личный кабинет</h1>
				<p className="muted">Откройте эту страницу из Telegram-бота — кнопкой «Кабинет».</p>
			</div>
		);

	const name = tg?.initDataUnsafe.user?.first_name;

	return (
		<main>
			<header>
				<h1>{name ? `${name}, ваш кабинет` : "Личный кабинет"}</h1>
				<p className="muted">Ассистент учитывает резюме и настройки в каждом ответе.</p>
			</header>

			{error && <div className="banner error">{error}</div>}

			<section className="card">
				<h2>Резюме</h2>
				{resume ? (
					<div className="resume">
						<div className="file-icon">📄</div>
						<div className="file-info">
							<div className="file-name">{resume.fileName}</div>
							<div className="muted small">
								{formatSize(resume.size)} · {resume.textLength.toLocaleString("ru-RU")} символов ·{" "}
								{new Date(resume.uploadedAt).toLocaleDateString("ru-RU")}
							</div>
						</div>
					</div>
				) : (
					<p className="muted">Резюме ещё не загружено. Подойдёт PDF, DOCX или TXT.</p>
				)}
				<input
					ref={fileInput}
					type="file"
					accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
					hidden
					onChange={upload}
				/>
				<div className="row">
					<button
						type="button"
						className="primary"
						disabled={busy === "upload"}
						onClick={() => fileInput.current?.click()}
					>
						{busy === "upload" ? "Загружаю…" : resume ? "Заменить" : "Загрузить резюме"}
					</button>
					{resume && (
						<>
							<button type="button" onClick={download}>
								Скачать
							</button>
							<button type="button" className="danger" onClick={removeResume}>
								Удалить
							</button>
						</>
					)}
				</div>
			</section>

			<section className="card">
				<h2>Что я ищу</h2>
				<label>
					Желаемая должность
					<input
						value={form.targetRole ?? ""}
						onChange={update("targetRole")}
						placeholder="Например, продакт-менеджер"
					/>
				</label>
				<label>
					Уровень
					<select value={form.experienceLevel ?? ""} onChange={update("experienceLevel")}>
						{LEVELS.map((level) => (
							<option key={level} value={level}>
								{level || "Не указан"}
							</option>
						))}
					</select>
				</label>
				<label>
					Город / страна
					<input
						value={form.location ?? ""}
						onChange={update("location")}
						placeholder="Москва"
					/>
				</label>
				<label>
					Формат работы
					<select value={form.workFormat ?? ""} onChange={update("workFormat")}>
						{FORMATS.map((format) => (
							<option key={format} value={format}>
								{format || "Не указан"}
							</option>
						))}
					</select>
				</label>
				<label>
					Зарплатные ожидания
					<input
						value={form.salaryExpectation ?? ""}
						onChange={update("salaryExpectation")}
						placeholder="Например, от 250 000 ₽ на руки"
					/>
				</label>
				<label>
					О себе и пожелания
					<textarea
						rows={4}
						value={form.about ?? ""}
						onChange={update("about")}
						placeholder="Какие компании интересны, что важно, чего не хочется"
					/>
				</label>
			</section>

			<section className="card">
				<h2>Стиль ответов</h2>
				<div className="segmented">
					{STYLES.map((style) => (
						<button
							type="button"
							key={style.value}
							className={form.answerStyle === style.value ? "active" : ""}
							onClick={() => setForm((prev) => ({ ...prev, answerStyle: style.value }))}
						>
							{style.label}
						</button>
					))}
				</div>
			</section>

			<section className="card">
				<h2>Переписка</h2>
				<p className="muted small">
					Бот помнит последние сообщения. Очистите историю, чтобы начать разговор с чистого листа.
				</p>
				<button type="button" className="danger" onClick={clearHistory}>
					Очистить историю
				</button>
			</section>

			<div className="save-bar">
				<button
					type="button"
					className="primary wide"
					disabled={!dirty || busy === "save"}
					onClick={save}
				>
					{busy === "save" ? "Сохраняю…" : dirty ? "Сохранить настройки" : "Всё сохранено"}
				</button>
			</div>

			{notice && <div className="toast">{notice}</div>}
		</main>
	);
}

function normalize(settings: Settings | null): Settings {
	if (!settings) return EMPTY;
	return {
		targetRole: settings.targetRole ?? "",
		experienceLevel: settings.experienceLevel ?? "",
		location: settings.location ?? "",
		workFormat: settings.workFormat ?? "",
		salaryExpectation: settings.salaryExpectation ?? "",
		answerStyle: settings.answerStyle ?? "balanced",
		about: settings.about ?? "",
	};
}
