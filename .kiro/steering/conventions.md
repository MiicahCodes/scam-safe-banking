# Conventions

## Commit messages

Use conventional commits: `type(scope): summary`

**Types:** `feat`, `fix`, `docs`, `chore`, `test`, `refactor`, `style`

**Scopes:** `safe-send`, `check-message`, `web`, `api`, `hooks`, `steering`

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
