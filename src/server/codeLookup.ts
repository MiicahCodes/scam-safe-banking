import { prisma } from "@/server/db";
import { normalizeCode } from "@/server/verdicts";

export type CodeLookup =
  | { codeVerdict: "sent"; sentMessageId: string; subject: string; sentAt: string }
  | { codeVerdict: "no-record" }
  | { codeVerdict: "no-code" };

export async function lookupCode(code: string | undefined): Promise<CodeLookup> {
  const normalized = normalizeCode(code);
  // A blank code is its own verdict, so skip the query.
  if (normalized === "") return { codeVerdict: "no-code" };

  const message = await prisma.sentMessage.findUnique({
    where: { code: normalized },
  });
  if (!message) return { codeVerdict: "no-record" };

  return {
    codeVerdict: "sent",
    sentMessageId: message.id,
    subject: message.subject,
    sentAt: message.sentAt.toISOString(),
  };
}
