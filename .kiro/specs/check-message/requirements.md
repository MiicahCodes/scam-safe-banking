# Requirements Document

## Introduction

Check a message runs in the browser on `fakeMessageCheck`, and the Scam questions screen sends that fake result to the server. This spec moves the whole check to the server. The sent-message log goes into the database, a new route checks the reference code against it, and links found in the message are checked with Google Safe Browsing and phone numbers with the FCC's public unwanted call complaints data. During a payment, the server saves the check and uses the saved result in the hold decision, instead of trusting a result sent by the browser.

The rules, wording and fallbacks come from `product.md`, `architecture.md` and `docs/plan.md`, with one change: the phone check uses the FCC complaints data instead of the FTC data, because the FTC API cannot look up a number (see the assumptions). A message is suspicious when it has no reference code, a code that is not in the log, or a link that Safe Browsing flags. An unflagged link or a phone number found in the FCC data does not make a message suspicious. The app never says a message is "safe". Both external services fall back to "could not check", and neither can make a request fail.

Requirement IDs use the `CM-` prefix. Requirement N has the ID `CM-N`, and its criteria are `CM-N.1`, `CM-N.2`, and so on. Tests start with the criterion ID, for example `CM-4.2:`.

Out of scope: remembering flagged messages to hold later payments, sign-in, rate limiting, and Spanish. All data is fictional.

Assumptions made where the request was silent. All of them were agreed in review except the data source change, which came from checking the data.

- The reference code stays a separate field next to the pasted message, as it is now. The server does not search the message text for a code.
- The message text, and the links and numbers found in it, are used in memory for the check and then dropped. Only the verdicts are stored. The cache is keyed by a SHA-256 hash of each link or number, so no link or number is stored. A hash does not show anyone a link they do not already know, but someone who already knows a link can hash it and see that it was checked.
- The FTC reported calls API cannot be searched by phone number. Its filters are the dates, state, city, area code, and the robocall flag, and the area code is most likely the filer's, not the caller's. The FCC's consumer complaints data (open data dataset `3xyp-aqkj`) can be searched by number. It has two number fields, `caller_id_number` and `advertiser_business_phone_number`, both stored as `NNN-NNN-NNNN`. A lookup of one number took about 0.3 seconds, needs no key, and the newest records were about a day old when checked. The phone check uses the FCC data and sends only the number.
- The FCC data is unverified complaints from consumers. A number that appears in it has been reported by other people, which does not prove anything. A number that does not appear has not been reported there, which does not make it safe. Wording must say both.
- A check applies to a payment only while the first scam question is answered Yes, which matches when the check is offered.
- The Safe Browsing key is sent in a request header, not in the URL, so it cannot end up in logs or error text. The FCC lookup needs no key.
- Sample numbers use the fictional 555-01xx range, which never appears in the FCC data, so the live demo cannot show "reported". The README says so. The "reported" wording is covered by tests with a stubbed FCC response.
- The Safe Browsing sample link is Google's malware test page, `http://testsafebrowsing.appspot.com/s/malware.html`. Google's own API documentation uses this exact address as its example of a URL that matches, so it is the one page whose API result is documented. The phishing test page is on Google's test site too, but its API result is not documented. The last task checks the sample with a real key.

## Glossary

- **Message_Check_Service**: The server code in `src/server/` that runs a check and returns a result.
- **Check_API**: The Next.js route `POST /api/message-checks` and its Zod validation.
- **Sent_Message_Log**: The database table of messages Harborlight sent to Margaret, each with a reference code, subject, and sent time.
- **Reference_Code**: The code in a real Harborlight message, in the form `HBL-YYYY-NNNN`.
- **Link_Finder**: The pure function that finds web links in message text.
- **Number_Finder**: The pure function that finds US phone numbers in message text.
- **Safe_Browsing_Client**: The server code that asks Google Safe Browsing about links.
- **FCC_Client**: The server code that looks up phone numbers in the FCC consumer complaints data.
- **API_Cache**: The database table that holds earlier verdicts from the two services, keyed by a hash.
- **Code_Verdict**: One of `sent`, `no-record`, or `no-code`.
- **Link_Verdict**: One of `flagged`, `not-flagged`, `could-not-check`, or `no-links`.
- **Phone_Verdict**: One of `reported`, `not-found`, `could-not-check`, or `no-numbers`.
- **Check_Result**: The saved result of one check: an id, the three verdicts, and the sent date and subject when the code matched.
- **Suspicious_Message**: A Check_Result with a Code_Verdict other than `sent`, or a Link_Verdict of `flagged`.
- **Hold_Decision**: The existing pure function that decides whether a paused payment is held.
- **Check_Screen**: The Check a message form and results, shown at `/check` and inline on the Scam questions screen.
- **Sample_Message**: A ready-made message on the Check_Screen for the demo.
- **Seed_Data**: The fictional demo data restored by Reset demo.
- **Scam_Keyword**: One of the words on the shared scam keyword list: gift card, crypto, Bitcoin, urgent, emergency, iTunes.
- **Demo_Number_Script**: The command `npm run demo:reported-number`, which prints a real reported phone number for the live demo.

## Requirements

### Requirement 1: Sent-message log in the database

**User Story:** As a reviewer, I want the sent-message log stored in the database, so that the check looks up real stored data and Reset demo puts it back.

#### Acceptance Criteria

1. THE Sent_Message_Log SHALL store each message with a unique Reference_Code, a subject, and a sent time.
2. WHEN the Seed_Data is loaded, THE Safe_Send_Server SHALL create the messages HBL-2026-0892 "Your statement is ready" sent on November 1, 2026, and HBL-2026-0901 "Your automatic payment was processed" sent on November 15, 2026.
3. WHEN Reset demo runs, THE Safe_Send_Server SHALL restore the Sent_Message_Log and delete every saved Check_Result and every API_Cache entry.
4. WHEN the Seed_Data is loaded more than once, THE Safe_Send_Server SHALL leave the Sent_Message_Log in the same state as loading it once.

### Requirement 2: Reference code lookup

**User Story:** As Margaret, I want to know whether Harborlight sent a message, so that I can tell a real one from a fake one.

#### Acceptance Criteria

1. WHEN the entered code matches a Reference_Code in the Sent_Message_Log, ignoring letter case and surrounding spaces, THE Message_Check_Service SHALL return a Code_Verdict of `sent` with that message's subject and sent time.
2. WHEN the entered code is not blank and matches no Reference_Code, THE Message_Check_Service SHALL return a Code_Verdict of `no-record`.
3. WHEN the entered code is missing or blank, THE Message_Check_Service SHALL return a Code_Verdict of `no-code`.

### Requirement 3: Finding links and phone numbers

**User Story:** As a reviewer, I want only the links and numbers to leave the server, so that the message text stays private.

#### Acceptance Criteria

1. THE Link_Finder SHALL return the `http` and `https` links in the message text, without trailing punctuation, without duplicates, and at most 10.
2. THE Number_Finder SHALL return the US phone numbers in the message text written as `(555) 555-0100`, `555-555-0100`, `555.555.0100`, `1-800-555-0100`, or `+1 555 555 0100`, normalized to 10 digits, without duplicates, and at most 3.
3. WHEN the message text has no links or no phone numbers, THE Link_Finder and THE Number_Finder SHALL return an empty list.
4. THE Message_Check_Service SHALL send only the links to Safe Browsing and only the phone numbers to the FCC, and SHALL NOT send the message text or the Reference_Code to either service.
5. THE Message_Check_Service SHALL leave Harborlight's own phone number from `src/lib/bank.ts` out of the numbers it looks up, so a message that contains only that number has a Phone_Verdict of `no-numbers`.

### Requirement 4: Link check with Google Safe Browsing

**User Story:** As Margaret, I want to know if a link in a message has been flagged as dangerous, so that I do not tap it.

#### Acceptance Criteria

1. WHEN the message has links and a Safe Browsing key is set, THE Safe_Browsing_Client SHALL ask Safe Browsing about all the links in one request for the threat types malware, social engineering, unwanted software, and potentially harmful applications.
2. WHEN Safe Browsing reports a match for any link, THE Message_Check_Service SHALL return a Link_Verdict of `flagged`.
3. WHEN Safe Browsing reports no match for every link, THE Message_Check_Service SHALL return a Link_Verdict of `not-flagged`.
4. WHEN the message has no links, THE Message_Check_Service SHALL return a Link_Verdict of `no-links` and make no request.
5. IF no Safe Browsing key is set, THEN THE Message_Check_Service SHALL return a Link_Verdict of `could-not-check` and make no request.
6. IF the Safe Browsing request fails, returns an error status, returns an unreadable body, or takes longer than 3 seconds, THEN THE Message_Check_Service SHALL use the cached verdict for each link when there is one, and otherwise return a Link_Verdict of `could-not-check`.
7. WHEN some links are flagged and others could not be checked, THE Message_Check_Service SHALL return `flagged`. WHEN none are flagged and some could not be checked, THE Message_Check_Service SHALL return `could-not-check`.
8. THE Safe_Browsing_Client SHALL send the key in a request header and SHALL NOT put it in the request URL.

### Requirement 5: Phone number check with FCC complaints data

**User Story:** As Margaret, I want to know if a phone number in a message has been reported by other people, so that I think twice before calling it.

#### Acceptance Criteria

1. WHEN the message has phone numbers, THE FCC_Client SHALL look up each number in the FCC consumer complaints data, matching it against both the caller ID number and the advertiser phone number written as `NNN-NNN-NNNN`, and return `reported` when at least one complaint matches.
2. WHEN no complaint matches, THE Message_Check_Service SHALL return a Phone_Verdict of `not-found`.
3. WHEN the message has no phone numbers, THE Message_Check_Service SHALL return a Phone_Verdict of `no-numbers` and make no request.
4. THE FCC_Client SHALL build each lookup only from the 10 digits of the number, so that text from the message cannot change the query.
5. IF a lookup fails, returns an error status, returns an unreadable body, or takes longer than 3 seconds, THEN THE Message_Check_Service SHALL use the cached verdict for that number when there is one, and otherwise return a Phone_Verdict of `could-not-check`.
6. WHEN some numbers are reported, THE Message_Check_Service SHALL return `reported`. WHEN none are reported and some could not be checked, THE Message_Check_Service SHALL return `could-not-check`.
7. THE Message_Check_Service SHALL NOT treat a Phone_Verdict of `reported` as making a message suspicious.

### Requirement 6: Caching of external results

**User Story:** As Margaret, I want a check to work when Google or the FCC data is down, so that I still get an answer.

#### Acceptance Criteria

1. WHEN an external request succeeds, THE Message_Check_Service SHALL store each link's or number's verdict in the API_Cache with the time, keyed by a SHA-256 hash of the normalized link or number and the kind of check.
2. THE API_Cache SHALL NOT store a link, a phone number, or any message text.
3. WHEN a cached verdict is less than 1 hour old, THE Message_Check_Service SHALL use it and make no request for that link or number.
4. WHEN an external request fails and an older cached verdict exists, THE Message_Check_Service SHALL use the older verdict.
5. WHEN an external request fails, THE Message_Check_Service SHALL NOT store anything for it in the API_Cache.
6. IF saving a verdict to the API_Cache fails after Safe Browsing or the FCC answered, THEN THE Message_Check_Service SHALL still return the verdict the service gave, and SHALL NOT fail the check.

### Requirement 7: Check result and what counts as suspicious

**User Story:** As Margaret, I want the same rule everywhere for what makes a message suspicious, so that the result and the payment hold agree.

#### Acceptance Criteria

1. WHEN a check finishes, THE Message_Check_Service SHALL save a Check_Result with its three verdicts, the matched sent message when there is one, and the time, and return its id.
2. THE Message_Check_Service SHALL treat a Check_Result as a Suspicious_Message when the Code_Verdict is `no-record` or `no-code`, or the Link_Verdict is `flagged`.
3. THE Message_Check_Service SHALL NOT treat a Link_Verdict of `not-flagged`, `could-not-check`, or `no-links`, or any Phone_Verdict, as making a message suspicious.

### Requirement 8: Check route

**User Story:** As Margaret, I want to paste a message and get a result, so that I can decide what to do.

#### Acceptance Criteria

1. WHEN a valid request arrives, THE Check_API SHALL answer with HTTP status 200 and a body `{ "check": { id, codeVerdict, linkVerdict, phoneVerdict, sentAt, subject } }`, where `sentAt` and `subject` are present only when the Code_Verdict is `sent`.
2. THE Check_API SHALL accept a message of 1 to 5,000 characters after trimming and an optional code of up to 40 characters, and SHALL validate them with Zod before calling the Message_Check_Service.
3. IF the message is empty after trimming, THEN THE Check_API SHALL answer with HTTP status 400 and the message "Please paste the message you want to check."
4. IF the body is not valid JSON or fails any other check, THEN THE Check_API SHALL answer with HTTP status 400 and a plain-language message.
5. THE Check_API SHALL NOT include the message text, a link, a phone number, or the entered code in any response.
6. IF Safe Browsing or the FCC data is missing, down, or slow, THEN THE Check_API SHALL still answer with status 200 and the verdicts `could-not-check` where a check could not be made.
7. IF an unexpected error occurs, THEN THE Check_API SHALL answer with HTTP status 500 and the existing generic message.

### Requirement 9: The message text is never stored or logged

**User Story:** As Margaret, I want my message kept private, so that pasting it does not create a record of it.

#### Acceptance Criteria

1. THE Message_Check_Service SHALL NOT write the message text, a link, or a phone number to the database.
2. THE Message_Check_Service SHALL NOT write the message text, a link, a phone number, an API key, or a request URL to any log or error output, including when an external request fails.
3. THE saved Check_Result SHALL hold only the verdicts, the matched sent message, and the time.
4. IF an unexpected error occurs, THEN THE Check_API and THE Payment_API SHALL log only the error's name and code, and SHALL NOT log its message, its stack, or any query arguments.

### Requirement 10: Using the saved check in a payment

**User Story:** As Margaret, I want my payment held when a message I checked is suspicious, so that a scammer cannot talk me past it.

#### Acceptance Criteria

1. WHEN Margaret submits the scam question answers, THE Payment_API SHALL accept an optional `messageCheckId` and SHALL NOT accept a `messageCheck` result from the browser.
2. IF the `messageCheckId` does not match a saved Check_Result, THEN THE Payment_API SHALL answer with HTTP status 400 and the message "We couldn't find that message check. Please check the message again."
3. WHEN the Hold_Decision runs, THE Safe_Send_Server SHALL load the saved Check_Result by its id and use it, and SHALL NOT use any verdict sent by the browser.
4. WHEN the answer to "Did someone contact you first?" is not Yes, THE Safe_Send_Server SHALL ignore the `messageCheckId`.
5. WHEN a payment is held, THE Safe_Send_Server SHALL link the Check_Result it used to the payment, and a request for that payment SHALL return that Check_Result.
6. WHEN Reset demo runs, THE Safe_Send_Server SHALL delete the saved Check_Results together with the payments.

### Requirement 11: Check screen and results

**User Story:** As Margaret, I want the result in plain words, so that I know what was found and what it means.

#### Acceptance Criteria

1. WHEN Margaret chooses "Check this message", THE Check_Screen SHALL send the code and message through the API_Client, show a loading state on the button, and show the result.
2. IF the request fails, THEN THE Check_Screen SHALL show the error message, keep the code and message she entered, and show no result.
3. WHEN the Code_Verdict is `sent`, THE Check_Screen SHALL show "We sent this" with the sent date and subject. WHEN it is `no-record`, THE Check_Screen SHALL show "We have no record of this message." WHEN it is `no-code`, THE Check_Screen SHALL say that real Harborlight messages always include a reference code.
4. WHEN the Link_Verdict is `flagged`, THE Check_Screen SHALL say the message has a link that has been flagged as dangerous. WHEN it is `not-flagged`, THE Check_Screen SHALL say no dangerous links were detected and that this does not mean the message is safe. WHEN it is `could-not-check`, THE Check_Screen SHALL say the links could not be checked right now. WHEN it is `no-links`, THE Check_Screen SHALL show nothing about links.
5. WHEN the Phone_Verdict is `reported`, THE Check_Screen SHALL say the number has been reported by other people and that the reports are not verified. WHEN it is `not-found`, THE Check_Screen SHALL say the number was not found in the FCC's unwanted call reports and that this does not mean it is safe. WHEN it is `could-not-check`, THE Check_Screen SHALL say the numbers could not be checked right now. WHEN it is `no-numbers`, THE Check_Screen SHALL show nothing about numbers.
6. THE Check_Screen SHALL NOT state that a message, link, or phone number is safe.
7. WHEN the check is a Suspicious_Message, THE Check_Screen SHALL show the warning, the Call us option, and, when a payment is held, the Cancel my held payment button.
8. WHEN Margaret uses the Check_Screen inside a payment, THE Scam questions screen SHALL keep the Check_Result and send its id with the answers.
9. THE Check_Screen SHALL use text of at least 18px, an icon or text with every status, and touch targets of at least 44px.
10. WHEN the Code_Verdict is `sent`, THE Check_Screen SHALL ask "Does your message match this one?" and say that someone could copy a real reference code onto a different message.
11. THE Check_Screen SHALL NOT show a check-mark icon in any check result, so that a result that found nothing does not look like approval. Results that found nothing SHALL use the info icon.
12. THE Check_Screen SHALL take each link and phone verdict's badge label, icon, and sentence from one table in `src/lib/messageFindingText.ts`.

### Requirement 12: Sample messages for the demo

**User Story:** As a reviewer, I want one-click sample messages, so that I can see every outcome without writing messages.

#### Acceptance Criteria

1. THE Check_Screen SHALL offer three Sample_Messages: a real Harborlight message with the code HBL-2026-0892, a fake message with the unknown code HBL-2026-9999 and a link to Google's Safe Browsing malware test page, and a fake message with no code that asks for gift cards.
2. WHEN Margaret chooses a Sample_Message, THE Check_Screen SHALL fill in the code and message and run the check.
3. THE Sample_Messages SHALL use `.example` addresses for every link except the Google test page, and phone numbers in the 555-01xx range.
4. THE Sample_Message buttons SHALL have text labels and be at least 44px tall.

### Requirement 13: Keys, environment, and documentation

**User Story:** As a developer, I want the key optional and server-only, so that the app runs without it and never exposes it.

#### Acceptance Criteria

1. THE Safe_Send_Server SHALL read `GOOGLE_SAFE_BROWSING_API_KEY` only through `src/server/env.ts`, treat it as optional, and never expose it to the browser.
2. THE `.env.example` file SHALL list `GOOGLE_SAFE_BROWSING_API_KEY` with an empty value and a comment.
3. THE README SHALL say that the key is optional, that the Safe Browsing free tier is for non-commercial use and a real bank would use Web Risk, that the FCC complaints data is unverified, is updated daily, needs no key, and is looked up by number, and what the Check_Screen shows without a Safe Browsing key.
4. THE README SHALL say that the live demo cannot show a Phone_Verdict of `reported`, because the sample numbers use the fictional 555-01xx range, and that the Link_Verdict `flagged` appears only when a Safe Browsing key is set.
5. THE product steering, architecture steering, and `docs/plan.md` SHALL name the FCC complaints data as the phone check source in place of the FTC data.
6. THE README SHALL have a Deploy section that says that, after merging, the Neon database needs `prisma db push` and the seed run again because of the new tables, and that `GOOGLE_SAFE_BROWSING_API_KEY` has to be added in Vercel's environment variables.

### Requirement 14: Remove the fakes

**User Story:** As a developer, I want the browser fakes removed, so that nothing decides a check in the browser.

#### Acceptance Criteria

1. WHEN no code uses `fakeMessageCheck`, THE codebase SHALL no longer contain `fakeMessageCheck` or `src/lib/fakeDecisions.ts`.
2. WHEN no code uses the fake sent-message list or the seeded bad link, THE codebase SHALL no longer contain them in `src/lib/prototypeData.ts`.
3. THE shared rule for a Suspicious_Message SHALL have one definition used by the Hold_Decision and the Check_Screen.

### Requirement 15: Scam words as an extra signal

**User Story:** As Margaret, I want a calm reminder when a message uses words scammers favor, so that I remember what Harborlight will never ask.

#### Acceptance Criteria

1. THE Message_Check_Service SHALL find the Scam_Keywords in the message text, ignoring letter case.
2. THE Pause_Rule and THE Message_Check_Service SHALL read the Scam_Keywords from one list that is defined once.
3. THE Check_API SHALL return the Scam_Keywords it found, which are words from the list and never text from the message, and SHALL NOT store them.
4. WHEN a message contains gift card, crypto, Bitcoin, or iTunes, THE Check_Screen SHALL show the note "Harborlight will never ask you to pay with gift cards or crypto." with an icon.
5. WHEN a message contains urgent or emergency, THE Check_Screen SHALL show the note "Harborlight will never rush you to act or to pay." with an icon.
6. WHEN a message contains no Scam_Keyword, THE Check_Screen SHALL show no note.
7. THE Scam_Keywords SHALL NOT change whether a message is a Suspicious_Message or what the Hold_Decision does.
8. THE notes SHALL NOT say or imply that Margaret is being scammed.

### Requirement 16: Seeing "reported" live

**User Story:** As a reviewer, I want to see a real "reported" result in the live demo, so that I can see that case without storing a real person's number.

#### Acceptance Criteria

1. WHEN a reviewer runs `npm run demo:reported-number`, THE Demo_Number_Script SHALL ask the FCC complaints data for the toll-free caller ID number with the most complaints in the last 30 days, and print that number with a one-line example message that contains it.
2. THE Demo_Number_Script SHALL NOT write the number to any file, log, or database.
3. IF the FCC cannot be reached or returns no number, THEN THE Demo_Number_Script SHALL print a plain message and exit with a failure status.
4. WHERE the environment variable `RUN_LIVE_CHECKS` is `true`, an optional live test SHALL get a number the same way, send a message with it to the check route, and confirm the Phone_Verdict is `reported` and that no table holds the number.
5. WHILE `RUN_LIVE_CHECKS` is not `true`, THE live test SHALL be skipped, and THE normal test suite SHALL NOT call the FCC.
6. THE README SHALL explain the Demo_Number_Script and the live test, and say why the sample messages use fictional numbers.
7. THE README SHALL list expiring saved checks under "With more time".
