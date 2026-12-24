# Pre-Kiro research and brainstorming notes

> **Source:** research and brainstorming done with Claude (claude.ai / Claude Code) before starting in Kiro, as the exercise allows ("supplementary aids for research, brainstorming").
> These are inputs, not the plan. Some architecture and design ideas were also sketched in this brainstorm; the plan, detailed design, specs and code are worked out in Kiro.

## 1. Exercise constraints (from the brief)

- Domain: personal finance, banking or fintech; a real problem for a real user.
- Public APIs where they serve the product.
- Built with Kiro's spec-driven workflow; Kiro is the primary environment.
- Public GitHub repo; ideally hosted, at minimum runnable locally with clear setup.
- Deliverables: Kiro specs (requirements, design, tasks), AI collaboration context captured by a Kiro hook, a working app (UX matters), README.
- Evaluated on: product thinking, spec quality, technical fluency, AI collaboration, ambiguity navigation, code quality.

## 2. Ideas considered

| Idea | Why considered | Why not chosen (so far) |
|---|---|---|
| Small business loan pre-screen (DSCR, SOFR pricing) | Close to previous lending experience | Less distinctive |
| Custom amortization schedule builder | Precise, testable maths | Test-heavy for 3-5 hours |
| Debit card dispute tracker | Real pain, Reg E deadlines | Banks already offer online disputes |
| Dual-control business payments | Very "commercial" | Less personal user story |
| **Scam protection for older customers** | Real, human problem; accessibility; payments and fraud controls | Chosen direction |

## 3. Direction going into Kiro

- **User:** an older bank customer who avoids digital banking because scam messages look convincing and there's no easy way to check them.
- **Draft problem statement (to refine in Kiro):** An older customer struggles to use digital banking confidently because scam texts and emails look convincing, and there's no simple way to check whether a message really came from their bank. Today they avoid the app and go to the branch, or ask family for help, which costs them independence and exposes them to scammers posing as "help."
- **Product framing:** a prototype of scam-protection features inside a fictional bank's online banking. Money and accounts are simulated.
- **Feature ideas:**
  - **Safe send:** pause risky payments (for example to a new payee) and ask the customer plain-language questions about scam warning signs before the money leaves.
  - **Check a message:** the customer pastes a text or email and the bank tells them whether it really sent it.
- **Stack:** Next.js (web), NestJS (API), Prisma, Postgres, Mantine UI, Docker Compose for local, hosted (candidates: Vercel, Render or Railway, Neon).
- **Rough architecture:** the browser shows screens; the API makes the decisions and holds any API keys.
- **Fictional bank name:** candidate Harborlight Bank (no match in the FDIC bank list). Label it as fictional in the app and README.

## 4. Research notes (with sources)

- Elder fraud: the FBI IC3 publishes an annual Elder Fraud Report with reported losses for people over 60. *Check the latest figures before citing.* https://www.ic3.gov
- Regulators care about how banks handle unauthorized transfers: CFPB v. Comerica Bank (Dec 2024, allegations) about Direct Express cardholders disputing unauthorized transfers. https://files.consumerfinance.gov/f/documents/cfpb_CFPB-v.-Comerica-Bank__Complaint_2024_12.pdf
- Regulation E (12 CFR 1005) sets consumer liability limits for unauthorized transfers based on how quickly they are reported. https://www.consumerfinance.gov/rules-policy/regulations/1005/
- Common scam warning signs (contacted first, urgency, someone posing as the bank, government or family, secrecy, payment by gift card, crypto or wire, remote access to a device) are standard consumer-protection warnings. *Cite an official source (FTC or CFPB consumer advice).*
- Similar ideas already exist: in-app bank message centres, the UK's 159 phone service and Confirmation of Payee, phone and carrier scam filters. Possible gap: a simple, accessible experience for older customers that combines checking a message with pausing a risky payment.

## 5. Candidate public APIs

| API | What it offers | Key | Notes |
|---|---|---|---|
| Google Safe Browsing | Checks URLs against Google's phishing and malware lists | Free key | Non-commercial use; Google Web Risk is the commercial version |
| FTC Do Not Call reported calls | Phone numbers consumers reported for unwanted calls | Free api.data.gov key | Complaint data, not a verified scam list; verify endpoint and terms |
| Frankfurter | Exchange rates (ECB data) | None | Only relevant for foreign transfers |

## 6. Open questions to settle in Kiro

### Product
- Is the problem statement right? Who exactly is the user, and what is the most painful moment?
- Final bank name and brand colours.
- Which feature is the core, and how are features split into specs?
- Spanish: full translation or key screens only?
- What's in scope, what's cut, and what to cut first if time runs short?

### Safe send
- When should a payment be paused (new payee, amount, other signals)?
- Which questions to ask, and how many?
- How are answers turned into an outcome? What are the outcomes?
- Should a high-risk payment be held? For how long, and what happens when the hold ends or the customer cancels?
- How to avoid annoying customers with normal, low-risk payments?

### Check a message
- How does the bank know whether it really sent a message? How does the check resist a scammer copying a real message?
- How to demo and test this without sending real texts or emails?
- How to handle links in a message (for example Safe Browsing), and what to say when a link isn't flagged or the API is down?
- How to handle phone numbers in a message?
- How to avoid giving false reassurance? What exactly should the app tell the customer?

### Architecture
- Backend modules, data model and API endpoints.
- How external APIs are called, cached, and what happens when a key is missing or an API is down.
- Login: needed for the demo, or one sample customer?
- What data is stored, and how to keep real personal data out of it.

### Design
- Which screens are needed, and which few to design in detail first?
- Accessibility for older customers: text size, contrast, tap targets, plain language.
- How the Mantine theme is set up and documented.
