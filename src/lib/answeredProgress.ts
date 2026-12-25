import type { Answers } from "../types/payment";

export interface AnsweredProgress {
  answered: number;
  total: number;
  percent: number;
}

/** How many of the listed questions have a yes or no answer. */
export function answeredProgress(answers: Answers, questionIds: string[]): AnsweredProgress {
  const total = questionIds.length;
  const answered = questionIds.filter((id) => {
    const answer = answers[id];
    return answer === "yes" || answer === "no";
  }).length;
  return { answered, total, percent: total === 0 ? 0 : (answered / total) * 100 };
}
