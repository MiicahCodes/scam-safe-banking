# Testing

## Rules

**Coverage:** every acceptance criterion in a spec gets at least one test. Name the test starting with the requirement ID: `SS-03: holds the transfer when…`

**TDD order:** write tests before the code. Run them first to confirm they fail, then write the implementation.

**Unhappy paths:** every feature needs tests for bad input, empty states, and external dependencies being down. Happy-path-only is not done.

**Don't mock the thing being tested.** Mock only what is outside it — database connections, external APIs, third-party SDKs. If you're testing a server function, don't mock the function; mock its dependencies.

**Real database tests where it matters.** For anything that queries or mutates data — especially filtering, ordering, constraints, or transactions — write integration tests against a real Postgres instance (use the local Docker database with a test-specific schema or database name). Unit tests with a mocked Prisma client are fine for logic that doesn't depend on query behaviour.

**Done means all three pass:** a task is not complete until `npm run build`, `npm run lint`, and `npm test` all pass cleanly.

## Test file locations

- Unit and integration tests: `src/test/`
- Name files after the module under test: `src/test/health.test.ts`, `src/test/risk-score.test.ts`
- Separate files for route tests and logic tests when the concerns are distinct

## Examples

```ts
// Acceptance criterion test
it("SS-03: holds the transfer when the risk score exceeds the threshold", async () => { … });

// Unhappy path
it("SS-03: returns 400 when amount is missing from the request", async () => { … });

// External API down
it("SS-07: falls back to cached result when the fraud API is unreachable", async () => { … });
```

## Test step and code step

Every task that changes code has a test step before the code step.

1. **Test step:** write the test that shows the problem. Run it and confirm it fails for the right reason. Commit the failing test on its own (`test(scope): ID summary`).
2. **Code step:** make the fix, run the tests until they pass, and commit the fix separately (`fix(scope): ID summary`).

The failing-test commit must still pass `npm run lint` and `npm run build`; only the new test fails. If the test needs a function or type that does not exist yet, add a minimal stub in the test commit so the build still compiles.

The "done" rule above applies to the code step: build, lint, and tests all pass.

**Exception:** a test of behavior that already works (a characterization test) cannot fail first. In that case, show it can fail by breaking the code temporarily, then restore the code and commit the test.
