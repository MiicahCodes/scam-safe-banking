# Harborlight Bank: scam-safe banking

A prototype of two scam-protection features inside a fictional online bank, built with Kiro.

## What and why

This is a demo of Harborlight Bank's online banking. It is for Margaret Chen, a retired customer who uses online banking carefully. She cannot tell a real bank message from a scam, and nothing makes her pause before money leaves her account.

The app adds two features:

- **Safe send.** Some payments are paused before they go. The app asks Margaret a few plain yes/no questions. If there are warning signs, the payment is held, and she can release it, cancel it, or call the bank. She always has the final say.
- **Check a message.** Margaret enters the reference code from a message. The app looks it up in Harborlight's log of sent messages and says either "We sent this" or "We have no record of this". Every real Harborlight message has a reference code, so a message with no code is itself a warning sign. The app also checks links and phone numbers as extra signals. It never says a message is "safe". It reports what it found.

The two features are linked. If Margaret says someone contacted her first, she can check that message without leaving the payment. If the message looks like a scam, the payment stays on hold.

All accounts, customers, messages, and payments are fictional. No real money moves, and the app labels itself as a demo. The demo opens straight on Margaret's account, with no sign-in.

## APIs and how they help

Both checks are extra signals. The core answer comes from Harborlight's own sent-message log.

**Google Safe Browsing** checks the links in a message.
- It adds a "flagged" result for a link Google lists as dangerous. A flagged link makes the message suspicious.
- The free tier is for non-commercial use only. A real bank would use Google Web Risk.
- The key is optional. Set `GOOGLE_SAFE_BROWSING_API_KEY` to turn it on. Without a key, or when Google cannot be reached, links show "could not be checked" and the rest of the check still works.

**FCC consumer complaints data** checks phone numbers.
- Numbers are found by number in the open data at `opendata.fcc.gov`. It needs no key.
- It adds a "reported" note when people have filed complaints about a number. The data is unverified complaints and is about a day old. A number that is not found is not proof that it is safe.
- The FTC reported-calls API was set aside, because the FCC data can be searched by number. See [docs/decisions.md](docs/decisions.md).
- If the FCC data cannot be reached, phone numbers show "could not be checked".

**Cache and fallbacks.** Results are saved in the database after the first successful call. When an API is down, the app uses the saved result. If there is none, it says it could not check. A missing key or an API outage never fails the request.

**What they never change.** A phone number in the FCC data never makes a message suspicious on its own. A message is suspicious only if it has no reference code, has a code that is not in Harborlight's log, or has a link that Safe Browsing flags. Harborlight's own number is not looked up. Scam words in a message, such as "gift card" or "urgent", are an extra note and never change the hold.

## Run it locally

Live demo: [https://scam-safe-banking.vercel.app](https://scam-safe-banking.vercel.app)

You need Node.js and Docker.

```bash
docker compose up -d
npm install
npm run db:push
npm run db:seed
npm run dev
```

The app runs at http://localhost:3000. `npm run db:seed` also resets the demo data to its starting state.

Environment variables go in `.env`, which mirrors `.env.example`. Never commit `.env`.

| Variable | What it does |
|---|---|
| `DATABASE_URL` | Postgres connection string. Required. The default in `.env.example` matches the Docker database. |
| `DEMO_MODE` | `true` turns on the Reset demo button and its route. It is off by default. `.env.example` sets it to `true` for local use. |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Optional. Turns on link checks. Without it, links show "could not be checked". |

### Try it

The demo starts with Margaret's balance at $12,450 and three saved payees: Water Board, Dr. Patel, and Corner Deli. The amounts below are the ones the seed data uses, so you can repeat each step after a reset.

1. A payment that goes straight through. Choose Send money, pick Water Board, enter $89, and press Continue. The payment goes straight through to the Sent screen, and the balance drops by $89. There are no questions, because Water Board is a saved payee and the amount is under $500.
2. A payment to someone new that is paused. Choose Send money, pick Someone new, type their name (it is required), enter $600, and press Continue. The payment is paused, and the app asks four yes/no questions. The rule is a new payee with $500 or more. Answer No to all four and press Continue: the payment is sent. Answer Yes to any question and it is held.
3. Holding it with a message check. Start the same payment to someone new for $600. Answer Yes to the first question, "Did someone contact you first?". A box offers to check the message. Press Try a sample, choose Gift card ask, and press Check this message. The result says the message has no reference code, which makes it suspicious. Answer the rest and press Continue. The payment is held, and the Held screen offers Release anyway, Cancel payment, and Call us first. Release anyway shows one confirmation first, which says what the check found. The held payment also appears on the account page with a Review payment button.
4. A memo with a scam word. Send money to Dr. Patel for $150 and type gift card in the memo. The payment is paused even though Dr. Patel is a saved payee and the amount is small.
5. The three samples. On Check a message, press Try a sample and choose each one:
   - **Real statement** has the reference code HBL-2026-0892, which is in Harborlight's log. The result is "We sent this", with the date and subject.
   - **Dangerous link** has a code that is not in the log, so the result is "No record", and the message is suspicious. The link is Google's own Safe Browsing test page. With a Safe Browsing key, it is also flagged as dangerous. Without a key, the result says "Couldn't check links right now".
   - **Gift card ask** has no reference code, which is a warning sign. The result is "No reference code", plus a note about gift cards.
6. A live "reported" number. The sample numbers are made up, so they never show "reported". Run `npm run demo:reported-number` to look up a real toll-free number with many recent complaints in the FCC data. It prints the number and an example message in the terminal only, and saves nothing. Paste the message into Check a message to see the phone number marked as reported. This needs internet access.
7. Reset demo. The account page has a Reset demo button when DEMO_MODE is true. It puts the balance, the payees, and the sent-message log back as they started, and removes any payments and saved checks.

### Deploy

After merging, run both of these against the Neon database, because of the new tables and the dropped column:

1. `npx prisma db push`
2. `npm run db:seed`

Then, in Vercel's environment variables, add `GOOGLE_SAFE_BROWSING_API_KEY`, and `DEMO_MODE=true` if it is not already set. Redeploy the app.

### Optional live test

`RUN_LIVE_CHECKS=true npx vitest run src/test/live-checks.test.ts` makes real network calls to both APIs. It is skipped otherwise and is never part of the normal test suite.

## Product decisions

The main decisions are below. Each one, with its reasons and the alternatives, is in [docs/decisions.md](docs/decisions.md).

- **Pause rule.** A payment is paused if the payee is new and the amount is $500 or more, or if the memo contains a scam word (gift card, crypto, Bitcoin, urgent, emergency, iTunes). Scam words are a weak signal, because scammers often tell victims what to write. The questions are the main protection. The rule decides when to ask them.
- **Yes/no questions only.** There is no free-text note field. It adds work for the customer and does not change the outcome.
- **The check is part of the payment.** Margaret checks a message from inside the questions. A suspicious message keeps the payment on hold, whatever else she answers, because scammers can coach answers but cannot fake a valid reference code.
- **A reference-code log.** Sender names and web domains can be spoofed, so the check asks whether Harborlight sent the message.
- **The server decides.** The server sets whether a payee is new and whether the payment is held. The browser only reports what Margaret picked and answered.
- **Held payments do not reserve money.** This keeps the demo simple. See the list below.
- **FCC data over the FTC API.** It can be searched by number and needs no key.
- **DEMO_MODE.** Reset demo stays available on the deployed demo, behind a flag that is off by default.

### How I worked with Kiro

- **Steering files** in `.kiro/steering` hold the product context, tech stack, structure, UI rules, testing rules, commit conventions, and a code review checklist. Kiro reads them in every session.
- **Specs** in [.kiro/specs](.kiro/specs) were written in order: requirements, then design, then tasks. Each task points back to the requirements it covers.
- **Test first.** Each task starts with a test that fails for the right reason, committed on its own. A separate commit then makes it pass. Build, lint, and tests must all pass before a task is done.
- **Code review.** Review findings became tasks in the spec before they were fixed, each with its own commit.
- **The AI log** records each prompt and its outcome. A hook writes it. Where the hook did not run, some prompts were added by hand.
- **Mockups** in [docs/design/mockups](docs/design/mockups) show every screen at phone width. The screens were built to match them.

### Specs, AI log, and tests

- Specs: [.kiro/specs](.kiro/specs)
- AI log: [docs/ai-log](docs/ai-log)
- Tests: [src/test](src/test)

## What I'd change with more time

- Saved message checks expire after a day if no payment uses them. They should expire on a schedule.
- Held payments should reserve money. Today, two held payments can add up to more than the balance, and the second release then fails with a "not enough" message.
- Remember checked messages, so a later payment that mentions the same contact is held automatically.
- Add Spanish.
- Use Google Web Risk instead of the free Safe Browsing tier.
- Add sign-in and checks that a payment belongs to the person making it.
- Add rate limiting.
- Load the FCC daily files into the database, instead of asking the FCC for each number.
- Pay someone new by email or phone, and show the name the bank has on file for it ("This goes to A. Rivera. Is that who you meant?"). A name that does not match is a strong warning sign, and it is safer than typing any name.
- Let Margaret choose a trusted contact, such as a family member, who gets a text when a payment is held.
- Name the exact hold reason on the Held screen, such as "You said someone contacted you first", instead of the general note.
- Make large first payments wait, for example 24 hours for $2,000 or more to someone new.
- Show the check result where the form was, or scroll to it. Today it appears below the form.
- Ask the four questions one at a time on small screens, as in the mockups.
- Make the "Sent" chips green, as in the mockups.

### Known gaps

- There is no sign-in and no ownership check. Anyone who opens the demo is Margaret.
- There is no rate limiting on the API routes.
- The live demo cannot show "reported" from the samples. Use `npm run demo:reported-number` on your own machine.
- The Safe Browsing check needs a key. Without one, links are not checked.
- The FCC data is partial and unverified, and a number that is not found proves nothing.
- Message checks are never deleted, except by Reset demo.
- The test helpers sit beside the tests instead of in a helpers folder, and `cm-3-4-5-7.test.ts` should have a name that says what it tests.
- The Yes/No questions bold the chosen option by changing the page directly. A styled radio would be cleaner.
- Mobile at 375 px is the design target. Larger screens were not designed separately.
- The AI log has some prompts that were added by hand, because the hook did not always run.

## AI tools

**Kiro** was the main tool. It wrote the steering files, the three specs, the hooks, and the code and tests, task by task. The AI log in [docs/ai-log](docs/ai-log) records those sessions.

**Claude** (Anthropic) was used alongside Kiro:
- Research before the specs, such as checking whether the FTC or FCC data could look up a phone number, and how Safe Browsing works.
- Reviewing Kiro's work between steps, and helping word some of my prompts.
- Debugging the logging hooks.
- The visual mockups in [docs/design/mockups](docs/design/mockups), which Kiro used as its design target.
- Comparing the final screens with the mockups, and testing the live demo.
- Kiro ran out of credits during the last checkpoint. Claude then made three small fixes (the confirm button label, the 404 page title, and the error for a missing payee name) and added the ideas under "What I'd change with more time". These are listed in the description of pull request 7.
- Drafting this section.

Claude's work is not in the Kiro AI log, because the hook only records Kiro sessions.
