import type { PendingAnswer } from "@/lib/store";

export const VALID_ANSWER_ERROR =
  "請輸入至少 15 個字的有效作答內容，純數字或無意義字元無法列入評估";

export function validateCustomAnswer(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return VALID_ANSWER_ERROR;

  const meaningful = Array.from(trimmed).filter((character) => /[\p{L}\p{N}]/u.test(character));
  if (meaningful.length < 15) return VALID_ANSWER_ERROR;

  const letters = meaningful.filter((character) => /\p{L}/u.test(character)).length;
  const hasMeaningfulText = letters >= 6;
  const uniqueMeaningful = new Set(meaningful.map((character) => character.toLocaleLowerCase()))
    .size;
  const isRepeatedNonsense = uniqueMeaningful < 3;

  if (!hasMeaningfulText || isRepeatedNonsense) return VALID_ANSWER_ERROR;
  return null;
}

export function isAnswerValid(answer: PendingAnswer): boolean {
  if (answer.selectedOption !== null) {
    return Number.isInteger(answer.selectedOption) && answer.selectedOption >= 0;
  }
  return validateCustomAnswer(answer.customAnswer || answer.answerText) === null;
}

export function summarizeValidAnswers(answers: PendingAnswer[]) {
  const total = answers.length;
  const validAnswers = answers.filter(isAnswerValid);
  const validCount = validAnswers.length;
  const validRatio = total === 0 ? 0 : validCount / total;
  const eligible = validCount >= 3 && validRatio >= 0.6;
  return { total, validCount, validRatio, validAnswers, eligible };
}
