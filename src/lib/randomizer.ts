import crypto from "crypto";

export interface QuestionOption {
  id: string;
  text: string;
  matchTarget?: string;
}

/**
 * Cryptographically secure Fisher-Yates shuffle using Node's crypto.randomInt.
 */
export function cryptoShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Selects up to `count` unique items from `pool` using cryptographic randomness.
 */
export function selectRandomQuestions<T extends { id: string }>(
  pool: readonly T[],
  count: number,
  randomizeOrder: boolean
): T[] {
  if (!randomizeOrder) {
    return pool.slice(0, count);
  }
  const shuffled = cryptoShuffle(pool);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

/**
 * Shuffles option order for a question while preserving original option IDs
 * so server-side grading against `correctAnswers` remains exact.
 * True/False, Fill-in-the-blank, and Matching questions keep deterministic or pair structure.
 */
export function buildShuffledOptionIds(
  options: QuestionOption[],
  questionType: string,
  randomizeOptions: boolean
): string[] {
  const ids = options.map((o) => o.id);
  if (
    !randomizeOptions ||
    questionType === "true_false" ||
    questionType === "fill_in_blank" ||
    ids.length <= 1
  ) {
    return ids;
  }
  return cryptoShuffle(ids);
}

/**
 * Server-side grading for all supported question types.
 */
export function gradeQuestion(
  questionType: string,
  userSelected: string[] | undefined | null,
  correctAnswers: string[]
): boolean {
  const selected = Array.isArray(userSelected)
    ? userSelected.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const expected = Array.isArray(correctAnswers)
    ? correctAnswers.map((s) => String(s).trim()).filter(Boolean)
    : [];

  if (selected.length === 0 || expected.length === 0) {
    return false;
  }

  switch (questionType) {
    case "multiple_choice": {
      const selSet = new Set(selected);
      const expSet = new Set(expected);
      if (selSet.size !== expSet.size) return false;
      for (const item of Array.from(expSet)) {
        if (!selSet.has(item)) return false;
      }
      return true;
    }
    case "fill_in_blank": {
      const userVal = selected[0] ?? "";
      return expected.some((ans) => ans === userVal);
    }
    case "matching": {
      const selSet = new Set(selected);
      const expSet = new Set(expected);
      if (selSet.size !== expSet.size) return false;
      for (const item of Array.from(expSet)) {
        if (!selSet.has(item)) return false;
      }
      return true;
    }
    case "single_choice":
    case "true_false":
    case "code_output":
    default: {
      return selected.length === 1 && expected.includes(selected[0]);
    }
  }
}
