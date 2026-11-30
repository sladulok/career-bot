import { desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.ts";
import {
	messagesTable,
	resumesTable,
	settingsTable,
	usersTable,
} from "../db/schema.ts";

export interface TelegramUserLike {
	id: number;
	firstName?: string;
	lastName?: string;
	username?: string;
	languageCode?: string;
}

/** Создаёт пользователя при первом обращении и обновляет имя/username при следующих */
export async function upsertUser(
	user: TelegramUserLike,
	startParameter?: string,
) {
	const name =
		[user.firstName, user.lastName].filter(Boolean).join(" ") || null;
	await db
		.insert(usersTable)
		.values({
			id: user.id,
			name,
			username: user.username ?? null,
			languageCode: user.languageCode ?? null,
			startParameter: startParameter ?? null,
		})
		.onConflictDoUpdate({
			target: usersTable.id,
			set: {
				name,
				username: user.username ?? null,
				languageCode: user.languageCode ?? null,
			},
		});
}

export async function getSettings(userId: number) {
	const [row] = await db
		.select()
		.from(settingsTable)
		.where(eq(settingsTable.userId, userId));
	return row ?? null;
}

export type SettingsInput = Partial<
	Omit<typeof settingsTable.$inferInsert, "userId" | "updatedAt">
>;

export async function saveSettings(userId: number, input: SettingsInput) {
	const values = { ...input, updatedAt: new Date() };
	const [row] = await db
		.insert(settingsTable)
		.values({ userId, ...values })
		.onConflictDoUpdate({ target: settingsTable.userId, set: values })
		.returning();
	return row;
}

export async function getResumeMeta(userId: number) {
	const [row] = await db
		.select({
			fileName: resumesTable.fileName,
			mimeType: resumesTable.mimeType,
			size: resumesTable.size,
			uploadedAt: resumesTable.uploadedAt,
			textLength: sql<number>`length(${resumesTable.text})`.mapWith(Number),
		})
		.from(resumesTable)
		.where(eq(resumesTable.userId, userId));
	return row ?? null;
}

export async function getResumeText(userId: number) {
	const [row] = await db
		.select({ text: resumesTable.text, fileName: resumesTable.fileName })
		.from(resumesTable)
		.where(eq(resumesTable.userId, userId));
	return row ?? null;
}

export async function getResumeFile(userId: number) {
	const [row] = await db
		.select({
			data: resumesTable.data,
			fileName: resumesTable.fileName,
			mimeType: resumesTable.mimeType,
		})
		.from(resumesTable)
		.where(eq(resumesTable.userId, userId));
	return row ?? null;
}

export async function saveResume(
	userId: number,
	file: { fileName: string; mimeType: string; data: Buffer; text: string },
) {
	const values = {
		fileName: file.fileName,
		mimeType: file.mimeType,
		size: file.data.length,
		data: file.data,
		text: file.text,
		uploadedAt: new Date(),
	};
	await db
		.insert(resumesTable)
		.values({ userId, ...values })
		.onConflictDoUpdate({ target: resumesTable.userId, set: values });
}

export async function deleteResume(userId: number) {
	await db.delete(resumesTable).where(eq(resumesTable.userId, userId));
}

export async function getHistory(userId: number, limit: number) {
	const rows = await db
		.select({ role: messagesTable.role, content: messagesTable.content })
		.from(messagesTable)
		.where(eq(messagesTable.userId, userId))
		.orderBy(desc(messagesTable.id))
		.limit(limit);
	return rows.reverse();
}

export async function addMessage(
	userId: number,
	role: "user" | "assistant",
	content: string,
) {
	await db.insert(messagesTable).values({ userId, role, content });
}

export async function clearHistory(userId: number) {
	await db.delete(messagesTable).where(eq(messagesTable.userId, userId));
}
