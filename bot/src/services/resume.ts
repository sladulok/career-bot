import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const SUPPORTED_RESUME_TYPES: Record<string, string> = {
	pdf: "application/pdf",
	docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	txt: "text/plain",
	md: "text/markdown",
};

export class ResumeError extends Error {}

function detectKind(fileName: string, mimeType?: string) {
	const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
	if (ext === "pdf" || mimeType === SUPPORTED_RESUME_TYPES.pdf) return "pdf";
	if (ext === "docx" || mimeType === SUPPORTED_RESUME_TYPES.docx) return "docx";
	if (ext === "txt" || ext === "md" || mimeType?.startsWith("text/"))
		return "text";
	return null;
}

/** Достаёт текст из PDF / DOCX / TXT. Бросает ResumeError с понятным текстом для пользователя. */
export async function extractResumeText(
	data: Buffer,
	fileName: string,
	mimeType?: string,
): Promise<{ text: string; mimeType: string }> {
	const kind = detectKind(fileName, mimeType);
	if (!kind)
		throw new ResumeError(
			"Поддерживаются файлы PDF, DOCX или TXT. Сохраните резюме в одном из этих форматов.",
		);

	let text = "";
	if (kind === "pdf") {
		const pdf = await getDocumentProxy(new Uint8Array(data));
		const result = await extractText(pdf, { mergePages: true });
		text = result.text;
	} else if (kind === "docx") {
		const result = await mammoth.extractRawText({ buffer: data });
		text = result.value;
	} else {
		text = data.toString("utf8");
	}

	text = text
		.replaceAll(String.fromCharCode(0), "")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
	if (text.length < 50)
		throw new ResumeError(
			"Не получилось прочитать текст из файла. Если это скан (картинка в PDF), загрузите версию с текстовым слоем или DOCX.",
		);

	const resolvedMime =
		kind === "pdf"
			? SUPPORTED_RESUME_TYPES.pdf
			: kind === "docx"
				? SUPPORTED_RESUME_TYPES.docx
				: (mimeType ?? "text/plain");
	return { text, mimeType: resolvedMime ?? "application/octet-stream" };
}
