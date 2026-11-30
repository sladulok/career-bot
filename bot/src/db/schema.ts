import {
	bigint,
	customType,
	integer,
	pgTable,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
	dataType() {
		return "bytea";
	},
});

export const usersTable = pgTable("users", {
	id: bigint("id", { mode: "number" }).primaryKey(),

	name: text("name"),
	username: text("username"),
	startParameter: text("start_parameter"),

	languageCode: text("language_code"),

	createdAt: timestamp("created_at").defaultNow(),
});

/** Настройки из личного кабинета (миниапп) */
export const settingsTable = pgTable("settings", {
	userId: bigint("user_id", { mode: "number" })
		.primaryKey()
		.references(() => usersTable.id, { onDelete: "cascade" }),
	targetRole: text("target_role"),
	experienceLevel: text("experience_level"),
	location: text("location"),
	workFormat: text("work_format"),
	salaryExpectation: text("salary_expectation"),
	answerStyle: text("answer_style").default("balanced").notNull(),
	about: text("about"),
	updatedAt: timestamp("updated_at").defaultNow(),
});

/** Резюме: одно на пользователя, файл хранится в БД (диск бесплатного Render не постоянный) */
export const resumesTable = pgTable("resumes", {
	userId: bigint("user_id", { mode: "number" })
		.primaryKey()
		.references(() => usersTable.id, { onDelete: "cascade" }),
	fileName: text("file_name").notNull(),
	mimeType: text("mime_type").notNull(),
	size: integer("size").notNull(),
	data: bytea("data").notNull(),
	text: text("text").notNull(),
	uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

/** История диалога с ассистентом */
export const messagesTable = pgTable("messages", {
	id: serial("id").primaryKey(),
	userId: bigint("user_id", { mode: "number" })
		.notNull()
		.references(() => usersTable.id, { onDelete: "cascade" }),
	role: text("role", { enum: ["user", "assistant"] }).notNull(),
	content: text("content").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof usersTable.$inferSelect;
export type InsertUser = typeof usersTable.$inferInsert;
export type Settings = typeof settingsTable.$inferSelect;
export type Resume = typeof resumesTable.$inferSelect;
