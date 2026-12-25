# Scam-safe banking (working title)

Work in progress for a spec-driven product exercise built with Kiro.

- Research and brainstorming done before Kiro: `docs/research/`
- AI collaboration log (captured by a Kiro hook): `docs/ai-log/`

This README is completed at the end of the build.

## Setup
`docker compose up -d`, then `npm install`, `npm run db:push`, `npm run db:seed` and `npm run dev`. `npm run db:seed` also resets the demo data.

## Demo mode
`DEMO_MODE=true` turns on the Reset demo button and its route. It is off by default. It is set to `true` in the Vercel project settings for the deployed demo, and in `.env.example` for local use.

## With more time
- Held payments do not reserve money. Two held payments can add up to more than the balance, and the second release then fails with a "not enough" message.
- Remember checked messages, so a later payment that mentions the same contact is held automatically.

