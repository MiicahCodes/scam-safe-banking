# Scam-safe banking (working title)

Work in progress for a spec-driven product exercise built with Kiro.

- Research and brainstorming done before Kiro: `docs/research/`
- AI collaboration log (captured by a Kiro hook): `docs/ai-log/`

This README is completed at the end of the build.

## Setup
`docker compose up -d`, then `npm install`, `npm run db:push`, `npm run db:seed` and `npm run dev`. `npm run db:seed` also resets the demo data.

## Demo mode
`DEMO_MODE=true` turns on the Reset demo button and its route. It is off by default. It is set to `true` in the Vercel project settings for the deployed demo, and in `.env.example` for local use.

## Check a message
The Check screen looks up a reference code in Harborlight's sent-message log. It also checks links and phone numbers, as extra signals.
- **Safe Browsing key (optional).** Set `GOOGLE_SAFE_BROWSING_API_KEY` to check links. The free tier is for non-commercial use only. A real bank would use Web Risk.
- **Without a key,** links show "could not be checked". An unknown or missing reference code still makes the message suspicious.
- **Phone numbers** are looked up by number in the FCC consumer complaints data. It is unverified complaint data, it is updated daily, and it needs no key. A number that is not found is not proof that it is safe.
- **Demo limits.** The live demo cannot show "reported", because the sample numbers are in the fictional 555-01xx range, which never appears in the FCC data. "Flagged" for a link needs a Safe Browsing key.
- **Harborlight's own number** is not looked up in the complaints data.
- **Scam-word notes** (such as "gift card" or "urgent" in a message) are an extra signal. They never change the suspicious rule or the payment hold.
- **Why the samples use fictional numbers.** Real numbers belong to real lines, and the complaints data changes daily, so a real sample would be unstable and could point at a real person. The 555-01xx range is reserved for fiction.
- **See "reported" locally.** `npm run demo:reported-number` queries the FCC complaints data for the toll-free caller ID with the most complaints in the last 30 days. It prints that number and a one-line example message to the terminal only. It writes nothing to a file, log or database. Paste the message into Check a message to see "reported". The number is real complaint data, so it is not stored and not used in the samples.
- **Optional live test.** `RUN_LIVE_CHECKS=true npx vitest run src/test/live-checks.test.ts` makes real network calls. It is skipped otherwise and is never part of the normal test suite.

## Deploy
After merging, run both of these against the Neon database, because of the new tables and the dropped column:
1. `npx prisma db push`
2. `npm run db:seed`

Then, in Vercel's environment variables, add `GOOGLE_SAFE_BROWSING_API_KEY` (and `DEMO_MODE=true` if it is not already set), and redeploy the app.
## With more time
- Held payments do not reserve money. Two held payments can add up to more than the balance, and the second release then fails with a "not enough" message.
- Remember checked messages, so a later payment that mentions the same contact is held automatically.
- Saved message checks expire after a day if no payment uses them.

