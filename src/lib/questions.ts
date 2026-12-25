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
  {
    id: "pressured",
    text: "Is someone pressuring you to pay quickly?",
    yesNote: "Being rushed is a good reason to slow down. A real request can wait while you check it.",
  },
  {
    id: "secret",
    text: "Did someone ask you to keep this payment secret?",
    yesNote: "Being asked to keep a payment secret is a good reason to pause. You can talk it over with someone you trust, or call us.",
  },
  {
    id: "gift-cards-or-crypto",
    text: "Were you asked to buy gift cards or crypto?",
    yesNote: "No real bank, government office, or company asks to be paid with gift cards or crypto.",
  },
];
