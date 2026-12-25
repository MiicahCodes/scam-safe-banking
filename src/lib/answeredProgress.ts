import type { Answers } from "../types/payment";

// Stub for task PD-T3.1. The real helper arrives in task 3.5.

export interface AnsweredProgress {
  answered: number;
  total: number;
  percent: number;
}

/** How many of the questions have a yes or no answer. */
export function answeredProgress(answers: Answers, questionIds: string[]): AnsweredProgress {
  void answers;
  void questionIds;
  return { answered: 0, total: 0, percent: 0 };
}
