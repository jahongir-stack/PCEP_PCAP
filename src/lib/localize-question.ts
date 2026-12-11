import translationsData from "../../prisma/data/translations.json";
import type { Lang } from "./i18n";

type TransEntry = { uz?: string; ru?: string; en?: string };

const data = translationsData as {
  topics: Record<string, TransEntry>;
  difficulties: Record<string, TransEntry>;
  questions: Record<string, TransEntry>;
  options: Record<string, TransEntry>;
  explanations: Record<string, TransEntry>;
};

function pick(entry: TransEntry | undefined, original: string, lang: Lang): string {
  if (!entry) return original;
  if (lang === "uz") return entry.uz ?? original;
  if (lang === "ru") return entry.ru ?? original;
  return entry.en ?? original;
}

export function localizeTopic(topic: string, lang: Lang): string {
  return pick(data.topics[topic], topic, lang);
}

export function localizeDifficulty(difficulty: string, lang: Lang): string {
  return pick(data.difficulties[difficulty], difficulty, lang);
}

export function localizeQuestionText(text: string, lang: Lang): string {
  return pick(data.questions[text], text, lang);
}

export function localizeOptionText(text: string, lang: Lang): string {
  return pick(data.options[text], text, lang);
}

export function localizeExplanation(text: string | null | undefined, lang: Lang): string {
  if (!text) return "";
  return pick(data.explanations[text], text, lang);
}
