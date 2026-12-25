import { describe, it } from "vitest";
import * as fc from "fast-check";
import { answeredProgress } from "../lib/answeredProgress";
import type { Answer, Answers } from "../types/payment";

const answerArb = fc.constantFrom<Answer | undefined>("yes", "no", null, undefined);

const caseArb = fc
  .record({
    ids: fc.uniqueArray(fc.stringMatching(/^q[a-z0-9]{1,6}$/), { minLength: 0, maxLength: 8 }),
    extraIds: fc.uniqueArray(fc.stringMatching(/^x[a-z0-9]{1,6}$/), { maxLength: 4 }),
  })
  .chain(({ ids, extraIds }) =>
    fc
      .tuple(
        fc.array(answerArb, { minLength: ids.length, maxLength: ids.length }),
        fc.array(fc.constantFrom<Answer>("yes", "no", null), {
          minLength: extraIds.length,
          maxLength: extraIds.length,
        }),
      )
      .map(([values, extraValues]) => {
        const answers: Answers = {};
        ids.forEach((id, i) => {
          const value = values[i];
          if (value !== undefined) answers[id] = value;
        });
        extraIds.forEach((id, i) => {
          answers[id] = extraValues[i];
        });
        return { ids, answers };
      }),
  );

describe("answeredProgress property", () => {
  // Feature: polish-and-docs, Property 3: Progress counts the answered questions
  it("PD-06.2: Feature: polish-and-docs, Property 3: Progress counts the answered questions", async () => {
    // Validates: Requirements 6.2
    await fc.assert(
      fc.property(caseArb, ({ ids, answers }) => {
        const result = answeredProgress(answers, ids);
        const expectedAnswered = ids.filter((id) => answers[id] === "yes" || answers[id] === "no").length;
        const expectedPercent = ids.length === 0 ? 0 : (expectedAnswered / ids.length) * 100;
        return (
          result.answered === expectedAnswered &&
          result.total === ids.length &&
          result.percent === expectedPercent &&
          result.percent >= 0 &&
          result.percent <= 100
        );
      }),
      { numRuns: 100 },
    );
  });
});
