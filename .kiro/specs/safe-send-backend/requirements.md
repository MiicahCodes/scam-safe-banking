# Requirements Document

## Introduction

The Safe send prototype runs entirely in the browser. The pause rule and hold decision are temporary fakes in `src/lib/fakeDecisions.ts`, and payments, balance and recent payments are held in memory or fixed. This spec replaces those fakes with a real backend: the pause rule and hold decision move into `src/server/` as pure functions, payments are stored in Postgres through Prisma, and a small set of Zod-validated API routes serve the screens. The frontend switches to a small API client, and the screens keep their current look and flow.

Requirement IDs use the `SS-` prefix. Requirement N has the ID `SS-N`, and its criteria are `SS-N.1`, `SS-N.2`, and so on. Tests start with the criterion ID, for example `SS-4.2:`.

Decisions carried in from `docs/decisions.md`: a zero amount shows an error, switching the first answer back to No clears the stored message check result, and the bank number in the held and confirm-release cards is a `tel:` link.

Out of scope: Check a message stays on `fakeMessageCheck` and gets its own spec. Sign-in, hold expiry, and Spanish stay deferred. All data is fictional.

Assumptions made where the request was silent:

- The server decides whether a payee is new. The form sends a payee id when Margaret picks a saved payee, and a payee name when she picks "Someone new". A payee sent as "Someone new" always counts as new, even when the name matches a saved payee, because a scammer can use a name she knows.
- A payment to a new payee becomes a known payee once the payment is sent, so the next payment to them is not new.
- Temporary: until the Check a message spec is built, the browser sends its fake message check result with the answers, and the server uses it in the hold decision. The browser could claim a message was clean, so this is not safe for production. The Check a message spec replaces it with a result the server stores and looks up itself.
- Demo only: Reset demo is open to any caller while demo mode is on, because the demo has one fictional account and no sign-in. A real bank would never expose it. Demo mode is the `DEMO_MODE` environment variable: on in Vercel, off by default.

## Glossary

- **Safe_Send_Server**: The server-side code in `src/server/` that applies the pause rule, hold decision and payment changes.
- **Pause_Rule**: The pure function in `src/server/` that decides whether a new payment is paused and why.
- **Hold_Decision**: The pure function in `src/server/` that decides, from the scam question answers and an optional message check result, whether a paused payment is held or proceeds.
- **Payment_API**: The Next.js route handlers under `src/app/api/` that validate requests with Zod and call the Safe_Send_Server.
- **API_Client**: The typed browser module in `src/lib/` that calls the Payment_API and returns a result instead of throwing on HTTP errors.
- **Prototype_State**: The shared React state in `src/lib/prototypeState.tsx`.
- **Payment**: A stored payment with payee name, amount in integer cents, memo, new-payee flag, status, hold reason, and timestamps.
- **Payment_Status**: One of `paused` (waiting for scam question answers), `held`, `sent`, or `cancelled`.
- **Hold_Reason**: One of `questions` or `suspicious-message`, set only while a Payment is held.
- **Known_Payee**: A payee Margaret has paid before, stored in the database.
- **Seed_Data**: Margaret's fictional account, balance, Known_Payees, and three recent sent payments.
- **Account_Summary**: The balance, Known_Payees, and recent payments returned for the Dashboard and the Send money form.
- **Recent_Payments**: The five most recent Payments with status `sent` or `held`, newest first.
- **Message_Check_Result**: The result object from the fake message check, with a code verdict and a link verdict.
- **Suspicious_Message**: A Message_Check_Result with no code, a code not in the sent-message log, or a flagged link. An unflagged link alone is not suspicious.
- **Error_Response**: A JSON body of the form `{ "error": { "code": string, "message": string } }`.
- **Dashboard**: The account page at `/`.
- **Send_Form**: The Send money form at `/send`.
- **Held_Screen**: The Payment held page at `/held`.
- **Confirm_Release_Screen**: The page at `/confirm-release`.
- **Reset_Demo_Button**: The Dashboard button that restores the Seed_Data.
- **Demo_Mode**: The state of the `DEMO_MODE` environment variable. It is on only when the value is `true`.
- **Answer_Note**: A short note with an icon shown under a scam question after Margaret answers Yes.

## Requirements

### Requirement 1: Pause rule as a pure server function

**User Story:** As Margaret, I want risky payments paused for the same reasons the prototype used, so that the real backend protects me the way the demo showed.

#### Acceptance Criteria

1. WHEN the payee is new and the amount is at least 50,000 cents, THE Pause_Rule SHALL return a pause decision that includes the reason `new-payee-large-amount`.
2. WHEN the payee is new and the amount is below 50,000 cents, THE Pause_Rule SHALL NOT include the reason `new-payee-large-amount`.
3. WHEN the payee is a Known_Payee, THE Pause_Rule SHALL NOT include the reason `new-payee-large-amount`, whatever the amount.
4. WHEN the memo contains gift card, crypto, Bitcoin, urgent, emergency, or iTunes in any letter case, THE Pause_Rule SHALL return a pause decision that includes a `memo-keyword` reason naming that keyword.
5. WHEN both the new-payee condition and a memo keyword apply, THE Pause_Rule SHALL return every reason that applies.
6. WHEN no reason applies, THE Pause_Rule SHALL return a pass decision with an empty reasons list.
7. THE Pause_Rule SHALL return the same decision for the same input without reading the database.

### Requirement 2: Hold decision as a pure server function

**User Story:** As Margaret, I want a suspicious message to keep my payment on hold even when my answers look clean, so that a scammer's coaching cannot clear it.

#### Acceptance Criteria

1. WHEN a Suspicious_Message result is given, THE Hold_Decision SHALL return a hold with the Hold_Reason `suspicious-message`, whatever the answers are.
2. WHEN no Suspicious_Message result is given and at least one answer is yes, THE Hold_Decision SHALL return a hold with the Hold_Reason `questions`.
3. WHEN no Suspicious_Message result is given and every answer is no, THE Hold_Decision SHALL return a proceed decision with no Hold_Reason.
4. WHEN the Message_Check_Result has a code verdict of `sent` and a link verdict of `not-flagged`, THE Hold_Decision SHALL treat it as not suspicious.
5. WHEN the Message_Check_Result has a code verdict of `no-code` or `no-record`, or a link verdict of `flagged`, THE Hold_Decision SHALL treat it as suspicious.

### Requirement 3: Payment storage and seed data

**User Story:** As a reviewer, I want payments and Margaret's account stored in a real database, so that the demo behaves like a real bank.

#### Acceptance Criteria

1. THE Safe_Send_Server SHALL store each Payment with payee name, amount in integer cents, memo, new-payee flag, Payment_Status, Hold_Reason, creation time, and update time.
2. THE database SHALL accept only `paused`, `held`, `sent`, and `cancelled` as a Payment_Status.
3. WHEN the Seed_Data is loaded, THE Safe_Send_Server SHALL create one account with an available balance of 1,245,000 cents.
4. WHEN the Seed_Data is loaded, THE Safe_Send_Server SHALL create the Known_Payees Water Board, Dr. Patel, and Corner Deli.
5. WHEN the Seed_Data is loaded, THE Safe_Send_Server SHALL create three sent Payments to Water Board for 8,900 cents on December 10, 2026, Dr. Patel for 15,000 cents on December 5, 2026, and Corner Deli for 2,350 cents on December 1, 2026.
6. WHEN the Seed_Data is loaded more than once, THE Safe_Send_Server SHALL leave the database in the same state as loading it once.

### Requirement 4: Create a payment

**User Story:** As Margaret, I want my payment checked as soon as I submit it, so that a normal payment goes straight through and a risky one is paused.

#### Acceptance Criteria

1. WHEN a create-payment request names a payee by id, THE Safe_Send_Server SHALL use the name of that Known_Payee and mark the payment as not new.
2. WHEN a create-payment request names a payee by name, THE Safe_Send_Server SHALL mark the payment as new, even when the name matches a Known_Payee.
3. IF a create-payment request names a payee id that is not a Known_Payee, THEN THE Safe_Send_Server SHALL reject the request and save nothing.
4. WHEN a valid create-payment request arrives, THE Safe_Send_Server SHALL run the Pause_Rule on the payment.
5. WHEN the Pause_Rule passes the payment, THE Safe_Send_Server SHALL save the Payment with status `sent`, as described in Requirement 6.
6. WHEN the Pause_Rule pauses the payment, THE Safe_Send_Server SHALL save the Payment with status `paused`, leave the balance unchanged, and return the pause reasons.
7. IF the amount is zero or negative, THEN THE Safe_Send_Server SHALL reject the request with the message "Please enter an amount greater than zero." and save nothing.
8. IF the amount is greater than the available balance, THEN THE Safe_Send_Server SHALL reject the request with the message "You don't have enough in your account for this payment." and save nothing.

### Requirement 5: Submit the scam question answers

**User Story:** As Margaret, I want my answers to decide whether my payment is held, so that a real warning sign stops the money from leaving.

#### Acceptance Criteria

1. WHEN valid answers arrive for a `paused` Payment, THE Safe_Send_Server SHALL run the Hold_Decision on the answers and the optional Message_Check_Result.
2. WHEN the Hold_Decision is proceed, THE Safe_Send_Server SHALL change the Payment to `sent`, as described in Requirement 6.
3. WHEN the Hold_Decision is hold, THE Safe_Send_Server SHALL change the Payment to `held`, store the Hold_Reason, and leave the balance unchanged.
4. IF the answers leave out a scam question, include an unknown question, or contain a value other than yes or no, THEN THE Safe_Send_Server SHALL reject the request and leave the Payment unchanged.
5. IF the Payment is not `paused`, THEN THE Safe_Send_Server SHALL reject the request and leave the Payment unchanged.

### Requirement 6: Sending a payment

**User Story:** As Margaret, I want the balance to go down exactly once when a payment is sent, so that the numbers I see are right.

#### Acceptance Criteria

1. WHEN a Payment becomes `sent`, THE Safe_Send_Server SHALL reduce the balance by the payment amount and set the status in a single all-or-nothing database transaction.
2. WHEN a Payment to a new payee becomes `sent` and no Known_Payee has that name, ignoring letter case, THE Safe_Send_Server SHALL add that payee to the Known_Payees.
3. IF the payment amount is greater than the available balance when the Payment would become `sent`, THEN THE Safe_Send_Server SHALL reject the change, leave the status and balance unchanged, and report that the account does not have enough money.
4. IF two requests try to send the same Payment at the same time, THEN THE Safe_Send_Server SHALL reduce the balance once.

### Requirement 7: Release and cancel a payment

**User Story:** As Margaret, I want to release or cancel a payment that is on hold, so that I always have the final say.

#### Acceptance Criteria

1. WHEN a release request arrives for a `held` Payment, THE Safe_Send_Server SHALL change the Payment to `sent`, as described in Requirement 6, and clear its Hold_Reason.
2. WHEN a cancel request arrives for a `paused` or `held` Payment, THE Safe_Send_Server SHALL change the Payment to `cancelled` and leave the balance and Known_Payees unchanged.
3. IF a release request arrives for a Payment that is not `held`, THEN THE Safe_Send_Server SHALL reject the request and leave the Payment and balance unchanged.
4. IF a cancel request arrives for a Payment that is `sent` or `cancelled`, THEN THE Safe_Send_Server SHALL reject the request and leave the Payment and balance unchanged.
5. IF the Payment does not exist, THEN THE Payment_API SHALL answer a release or cancel request with a not-found error.

### Requirement 8: Account summary and recent payments

**User Story:** As Margaret, I want to see my current balance and recent payments, so that I can trust what the bank shows me.

#### Acceptance Criteria

1. WHEN an account summary request arrives, THE Payment_API SHALL return the available balance in cents, the Known_Payees with id and name, and the Recent_Payments.
2. THE Payment_API SHALL return each recent payment with its id, payee name, amount in cents, creation date, and status.
3. THE Payment_API SHALL leave `paused` and `cancelled` Payments out of the Recent_Payments.
4. WHEN a Payment is `held`, THE Dashboard SHALL show the text "On hold" with an icon beside it in that payment's row.
5. WHEN a Payment is `sent`, THE Dashboard SHALL show it without the "On hold" label.

### Requirement 9: Validation and safe errors

**User Story:** As a reviewer, I want bad input rejected clearly and server problems hidden, so that the API is safe to expose.

#### Acceptance Criteria

1. WHEN a request arrives, THE Payment_API SHALL validate the request body and the payment id with Zod before calling the Safe_Send_Server.
2. IF the request body is not valid JSON or fails validation, THEN THE Payment_API SHALL answer with HTTP status 400 and an Error_Response with a plain-language message.
3. IF the payee name is empty after trimming, is longer than 80 characters, or the memo is longer than 200 characters, THEN THE Payment_API SHALL reject the request as invalid.
4. IF a create-payment request has both a payee id and a payee name, or neither, THEN THE Payment_API SHALL reject the request as invalid.
5. IF the amount is not a whole number of cents, THEN THE Payment_API SHALL reject the request as invalid.
6. IF a request conflicts with the Payment's current status or the account balance, THEN THE Payment_API SHALL answer with HTTP status 409 and an Error_Response.
7. IF an unexpected error occurs, including a database error, THEN THE Payment_API SHALL answer with HTTP status 500 and the message "Something went wrong. Please try again." and no stack trace, database message, or table name.
8. IF an unexpected error occurs, THEN THE Payment_API SHALL record it in the server log.
9. THE Payment_API SHALL return only the fields the screens use, and no internal fields such as account ids or update times.

### Requirement 10: API client and screen integration

**User Story:** As Margaret, I want the screens to work the same way as before, so that the demo flow does not change.

#### Acceptance Criteria

1. THE API_Client SHALL provide one typed function for each Payment_API route and return either the data or an error with its message.
2. IF the network request fails, THEN THE API_Client SHALL return the error message "We couldn't reach Harborlight. Please try again."
3. WHEN Margaret submits the Send_Form with valid input, THE Send_Form SHALL send the payment through the API_Client and go to `/sent` when the status is `sent` or to `/questions` when it is `paused`.
4. WHEN Margaret submits the Scam questions screen, THE Scam questions screen SHALL send the answers and the current Message_Check_Result through the API_Client and go to `/sent` or `/held` by the returned status.
5. WHEN Margaret chooses Release anyway on the Held_Screen, THE Held_Screen SHALL call the release route, going first to the Confirm_Release_Screen when the Hold_Reason is `suspicious-message`.
6. WHEN Margaret chooses Cancel payment on the Held_Screen, the Confirm_Release_Screen, or the Check a message screen, THE screen SHALL call the cancel route and go to `/cancelled`.
7. IF an API_Client call returns an error, THEN THE screen SHALL show the error message, stay on the same screen, and keep what Margaret entered.
8. THE Prototype_State SHALL keep the payment id, the returned status, the pause reasons, and the Hold_Reason from the API instead of computing them in the browser.
9. THE frontend SHALL stop calling `fakePauseRule` and `fakeHoldDecision`.
10. WHEN Margaret checks a message, THE Check a message screen SHALL keep using `fakeMessageCheck`.

### Requirement 11: Dashboard and Send money form data

**User Story:** As Margaret, I want the balance, payees, and recent payments to come from the bank, so that they change when I send money.

#### Acceptance Criteria

1. WHEN the Dashboard opens, THE Dashboard SHALL load the Account_Summary through the API_Client and show the balance and Recent_Payments from it.
2. WHEN a payment has been sent and Margaret returns to the Dashboard, THE Dashboard SHALL show the lower balance.
3. WHEN a payment has been cancelled and Margaret returns to the Dashboard, THE Dashboard SHALL show the same balance and Recent_Payments as before the payment.
4. WHILE the Account_Summary is loading, THE Dashboard SHALL show the text "Loading your account…".
5. IF the Account_Summary cannot be loaded, THEN THE Dashboard SHALL show an error message and a "Try again" button.
6. WHEN the Send_Form opens, THE Send_Form SHALL list the Known_Payees from the Account_Summary and the option "Someone new".
7. WHEN Margaret submits the Send_Form, THE Send_Form SHALL check the amount against the balance from the Account_Summary.

### Requirement 12: Reset demo

**User Story:** As a reviewer, I want to put the demo back to its starting point, so that I can run the same walkthrough again.

#### Acceptance Criteria

1. WHILE demo mode is on, THE Dashboard SHALL show a Reset_Demo_Button with the text "Reset demo", at least 44px tall, in the low-emphasis button style.
2. WHEN Margaret chooses the Reset_Demo_Button, THE Payment_API SHALL delete every Payment and restore the Seed_Data.
3. WHEN the reset succeeds, THE Dashboard SHALL show the seeded balance, payees, and Recent_Payments.
4. WHEN the reset succeeds, THE Prototype_State SHALL clear the current payment, answers, and Message_Check_Result.
5. IF the reset fails, THEN THE Dashboard SHALL show an error message and keep what it was showing.

### Requirement 13: Decisions carried in from the prototype

**User Story:** As Margaret, I want clear messages and a number I can tap, so that the screens help me in the moment.

#### Acceptance Criteria

1. WHEN Margaret submits the Send_Form with an amount of zero or less, THE Send_Form SHALL show "Please enter an amount greater than zero." under the amount field.
2. WHEN Margaret changes the first scam question from Yes to No, THE Scam questions screen SHALL clear the stored Message_Check_Result and hide the check result.
3. WHEN the Held_Screen or the Confirm_Release_Screen shows the bank phone number, THE screen SHALL show it as a `tel:` link that dials the number from `src/lib/bank.ts`.
4. THE phone number link SHALL be at least 44px tall.

### Requirement 14: Review a held payment from the Dashboard

**User Story:** As Margaret, I want to come back to a payment that is on hold, so that I can release or cancel it later.

#### Acceptance Criteria

1. WHEN a payment request for an existing payment id arrives, THE Payment_API SHALL return that payment with its status, Hold_Reason, and stored Message_Check_Result.
2. IF the payment id is malformed or does not exist, THEN THE Payment_API SHALL answer with HTTP status 400 or 404 and an Error_Response.
3. WHEN the Hold_Decision holds a payment, THE Safe_Send_Server SHALL store the Message_Check_Result that was sent with the answers, or none, with the Payment.
4. WHEN a Payment is `held`, THE Dashboard SHALL show a "Review payment" button in its row, at least 44px tall.
5. WHEN Margaret chooses "Review payment", THE Dashboard SHALL load the payment through the API_Client, restore it in the Prototype_State with its Hold_Reason and Message_Check_Result, and go to the Held_Screen.
6. IF the payment is no longer `held` or cannot be loaded, THEN THE Dashboard SHALL show an error message and stay on the Dashboard.

### Requirement 15: Demo mode

**User Story:** As a reviewer, I want Reset demo available on the deployed demo but off everywhere else by default, so that a copy of this app does not expose a wipe button by accident.

#### Acceptance Criteria

1. THE Safe_Send_Server SHALL read `DEMO_MODE` only through `src/server/env.ts` and treat any value other than `true` as off.
2. WHILE Demo_Mode is off, THE Payment_API SHALL answer a reset request with HTTP status 403 and the message "Reset isn't available here.", and change no data.
3. WHILE Demo_Mode is on, THE Payment_API SHALL reset the data as described in Requirement 12.
4. THE Payment_API SHALL include whether Demo_Mode is on in the Account_Summary, and THE Dashboard SHALL show the Reset_Demo_Button only while it is on.
5. THE README SHALL say that `DEMO_MODE=true` is set in Vercel and is off by default.

### Requirement 16: Notes under the other scam questions

**User Story:** As Margaret, I want a short calm explanation when I answer Yes to a question, so that I understand why it matters.

#### Acceptance Criteria

1. WHEN Margaret answers Yes to "Is someone pressuring you to pay quickly?", THE Scam questions screen SHALL show the Answer_Note "Being rushed is a good reason to slow down. A real request can wait while you check it." under that question.
2. WHEN Margaret answers Yes to "Did someone ask you to keep this payment secret?", THE Scam questions screen SHALL show the Answer_Note "Being asked to keep a payment secret is a good reason to pause. You can talk it over with someone you trust, or call us." under that question.
3. WHEN Margaret answers Yes to "Were you asked to buy gift cards or crypto?", THE Scam questions screen SHALL show the Answer_Note "No real bank, government office, or company asks to be paid with gift cards or crypto." under that question.
4. THE Answer_Note SHALL show an icon beside text of at least 18px, and SHALL NOT say or imply that Margaret is being scammed.
5. WHEN Margaret changes the answer to No, THE Scam questions screen SHALL remove that question's Answer_Note.
6. THE first question SHALL keep its inline message check offer and SHALL NOT show an Answer_Note.
