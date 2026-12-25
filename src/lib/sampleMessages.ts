/** A ready-made message the reviewer can check with one click. */
export type SampleMessage = {
  id: string;
  /** The button text. */
  label: string;
  /** The reference code, or "" when the message has none. */
  code: string;
  text: string;
};

// Stub: the three samples are added in task 11.2.
export const SAMPLE_MESSAGES: SampleMessage[] = [];
