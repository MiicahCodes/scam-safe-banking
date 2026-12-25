import type { MessageCheckResult } from "@/types/messageCheck";
// STUBS (task 8.1): task 8.3 implements both.
export async function checkMessage(input: { code?: string; message: string }): Promise<MessageCheckResult> {
  void input;
  return { id: "", codeVerdict: "no-code", linkVerdict: "no-links", phoneVerdict: "no-numbers" };
}
export async function getMessageCheck(id: string): Promise<MessageCheckResult | null> {
  void id;
  return null;
}
