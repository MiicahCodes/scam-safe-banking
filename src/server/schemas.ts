import { z } from "zod";
import { QUESTIONS } from "@/lib/questions";

export const MESSAGES = {
  invalidAmount: "Please enter an amount greater than zero.",
  unknownPayee: "Please choose who you're paying.",
  invalidAnswers: "Please answer every question with Yes or No.",
  emptyMessage: "Please paste the message you want to check.",
  invalidRequest: "Something in that request wasn't right. Please check it and try again.",
} as const;

const MAX_AMOUNT_CENTS = 1_000_000_000;

// Only a zero or negative whole number is an "invalid amount"; a fraction or oversize value is a malformed request.
const amountCents = z
  .number({ error: MESSAGES.invalidAmount })
  .int(MESSAGES.invalidRequest)
  .min(1, MESSAGES.invalidAmount)
  .max(MAX_AMOUNT_CENTS, MESSAGES.invalidRequest);

const payeeFields = {
  payeeId: z.string().min(1, MESSAGES.invalidRequest).optional(),
  newPayeeName: z.string().trim().min(1, MESSAGES.invalidRequest).max(80, MESSAGES.invalidRequest).optional(),
};

export const createPaymentSchema = z
  .object({
    ...payeeFields,
    amountCents,
    memo: z.string().max(200, MESSAGES.invalidRequest).default(""),
  })
  .strict()
  .refine((value) => (value.payeeId === undefined) !== (value.newPayeeName === undefined), {
    message: MESSAGES.invalidRequest,
  });

const answer = z.enum(["yes", "no"], { error: MESSAGES.invalidAnswers });

const answerShape = Object.fromEntries(QUESTIONS.map((question) => [question.id, answer]));

export const messageCheckSchema = z
  .object({
    codeVerdict: z.enum(["sent", "no-record", "no-code"]),
    linkVerdict: z.enum(["flagged", "not-flagged"]),
    date: z.string().optional(),
    subject: z.string().optional(),
    id: z.string().optional(),
    phoneVerdict: z.enum(["reported", "not-found", "could-not-check", "no-numbers"]).optional(),
  })
  .strict()
  // Temporary until task 9: the browser fake sends no id or phone verdict, so fill them in.
  .transform((check) => ({ ...check, id: check.id ?? "legacy", phoneVerdict: check.phoneVerdict ?? ("no-numbers" as const) }));

export const answersSchema = z
  .object({
    answers: z.strictObject(answerShape, { error: MESSAGES.invalidAnswers }),
    messageCheckId: z.string().nullish(),
    // Stub until task 9.2: the browser must not send a result, but the old field is still accepted.
    messageCheck: messageCheckSchema.nullish(),
  })
  .strict();

// Ids are cuids (lowercase letters and digits). Anything else cannot be a payment, so reject it early.
export const paymentIdSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{20,32}$/, MESSAGES.invalidRequest),
});

export const MAX_MESSAGE_LENGTH = 5000;
export const MAX_CODE_LENGTH = 40;
export const checkMessageSchema = z
  .object({
    code: z.string(MESSAGES.invalidRequest).max(MAX_CODE_LENGTH, MESSAGES.invalidRequest).optional(),
    message: z
      .string(MESSAGES.invalidRequest)
      .trim()
      .min(1, MESSAGES.emptyMessage)
      .max(MAX_MESSAGE_LENGTH, MESSAGES.invalidRequest),
  })
  .strict();
