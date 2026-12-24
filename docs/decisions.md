# Decisions

**Date:** 2026-12-23
**Decision:** Use a shell `command` action (no agent) for the prompt-logging hook.
**Reason:** Runs without spending credits; exits 0 with no stdout so it never injects context or blocks a prompt.
**Alternatives:** Agent action — would work but costs credits and could add unwanted context.

---

**Date:** 2026-12-23
**Decision:** Use an `agent` action for the outcome-logging hook.
**Reason:** Structured log-writing requires reading the existing file and composing text across sections, which a shell one-liner can't do reliably.
**Alternatives:** Shell command — feasible for simple appends but not for finding the latest section and inserting structured content.

---

**Date:** 2026-12-23
**Decision:** Store the two hooks in separate files.
**Reason:** One concern per file makes each hook easier to read, edit, or disable independently.
**Alternatives:** Single combined hook file — slightly less ceremony but couples unrelated behaviours.

---
