# Conventions

## Commit messages

Use conventional commits: `type(scope): summary`

**Types:** `feat`, `fix`, `docs`, `chore`, `test`, `refactor`, `style`

**Scopes:** `safe-send`, `check-message`, `web`, `api`, `hooks`, `steering`, `polish`

**Summary:** lower case, no full stop, as short as possible

If there is a task ID, place it after the scope and before the summary:
```
feat(safe-send): SS-T3 add risk scoring
```

A body is fine when the change needs explaining. Leave a blank line between the summary and body.

Do not add `Co-authored-by`, "generated with", or any other AI-attribution lines. The AI log covers that.

### Examples

```
chore(hooks): add logging hooks
feat(safe-send): SS-T3 add risk scoring
fix(api): handle missing transaction id
docs(steering): add commit message conventions
refactor(check-message): extract pattern matcher
```

## Branches

`main` is always working and is what reviewers see. Never commit broken work directly to it.

One branch per spec or piece of work:

| Prefix | Use | Example |
|---|---|---|
| `feat/<spec>` | a spec's worth of feature work | `feat/safe-send` |
| `fix/<short-name>` | bug fixes | `fix/risk-score-null` |
| `chore/<short-name>` | setup, tooling, config | `chore/logging-hooks` |
| `docs/<short-name>` | documentation only | `docs/adr-auth` |

Names are lowercase with hyphens. Merge into `main` via a pull request using a normal merge (not squash), so the full commit history is preserved.

Keep the AI log on the same branch as the work and commit them together.

## Review fixes

Review findings become tasks in the spec's `tasks.md`, under a "Review fixes" section, before they are fixed. Each task gets its own commit, with the task ID in the commit message.
