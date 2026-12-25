/** The scam questions, in the order they are shown. Each has a stable id. */
export interface Question {
  id: string;
  text: string;
  /** Calm note shown under the question when the answer is Yes. */
  yesNote?: string;
}

/** The question whose Yes answer offers to check the message that contacted the customer. */
export const CONTACTED_FIRST_QUESTION_ID = "contacted-first";

export const QUESTIONS: Question[] = [
  { id: "contacted-first", text: "Did someone contact you first asking you to make this payment?" },
  { id: "pressured", text: "Is someone pressuring you to pay quickly?" },
  { id: "secret", text: "Did someone ask you to keep this payment secret?" },
  { id: "gift-cards-or-crypto", text: "Were you asked to buy gift cards or crypto?" },
];
