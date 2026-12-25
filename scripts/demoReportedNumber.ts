import { pathToFileURL } from "node:url";
import { findReportedDemoNumber } from "../src/server/reportedNumber.ts";

export async function run(fetchFn: typeof fetch = fetch, print: (line: string) => void = console.log): Promise<number> {
  const number = await findReportedDemoNumber(fetchFn);
  if (number === null) {
    print("We couldn't get a reported number from the FCC data right now. Please try again later.");
    return 1;
  }
  print(`Most-reported toll-free number in the last 30 days (FCC complaints data): ${number}`);
  print("");
  print(`Final notice from your bank: call ${number} today to avoid fees.`);
  print("");
  print("Paste the message above into Check a message to see a reported result.");
  return 0;
}

// Only run when executed directly, not when imported by tests.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run();
}
