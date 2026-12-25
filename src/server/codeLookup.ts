export type CodeLookup =
  | { codeVerdict: "sent"; sentMessageId: string; subject: string; sentAt: string }
  | { codeVerdict: "no-record" }
  | { codeVerdict: "no-code" };

// Stub: the real lookup is added in task 4.2.
export async function lookupCode(code: string | undefined): Promise<CodeLookup> {
  void code;
  return { codeVerdict: "no-code" };
}
