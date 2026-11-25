# Learning Testing with Vitest

This document records the Vitest concepts used in this repository so they are easy to revisit later.

## Mocking dependencies

The main relationship to remember is:

- `vi.mock()` replaces a dependency.
- `vi.fn()` creates a fake function.
- `vi.mocked()` helps TypeScript understand that an imported function is mocked.
- `mockResolvedValue()` controls the successful result of an asynchronous fake function.
- `mockRejectedValue()` controls the error produced by an asynchronous fake function.

## `vi.mock()` replaces a dependency

Use `vi.mock()` when the code being tested imports something that should not run for real during the test, such as a database repository or an external API client.

```ts
vi.mock("./journal-repository", () => ({
  JournalRepository: {
    userExists: vi.fn(),
    createIfMissing: vi.fn(),
  },
}));
```

After this replacement, calls to these repository methods do not reach the real database.

## `vi.fn()` creates a fake function

`vi.fn()` creates a function whose behavior and calls Vitest can track.

```ts
const saveAnswer = vi.fn();

saveAnswer("My answer");

expect(saveAnswer).toHaveBeenCalledWith("My answer");
```

It can be used directly or as part of a dependency replaced by `vi.mock()`.

## `vi.mocked()` provides the mocked TypeScript type

An imported function still has its original TypeScript type even after `vi.mock()` replaces it at runtime. `vi.mocked()` tells TypeScript to treat it as a mocked function so mock methods are available safely.

```ts
vi.mocked(JournalRepository.userExists).mockResolvedValue(true);
```

This does not create another mock. It provides a correctly typed reference to the mock that already exists.

## Controlling asynchronous results

### Successful result with `mockResolvedValue()`

Use this when the real asynchronous function would successfully return a value:

```ts
vi.mocked(JournalRepository.userExists).mockResolvedValue(true);
```

It behaves like:

```ts
async function userExists() {
  return true;
}
```

### Error result with `mockRejectedValue()`

Use this when the real asynchronous function should fail:

```ts
vi.mocked(submitJournalAnswer).mockRejectedValue(new JournalNotFoundError());
```

It behaves like an asynchronous function that throws that error.

## Complete example

```ts
vi.mock("./user-repository", () => ({
  UserRepository: {
    findById: vi.fn(),
  },
}));

it("returns the user", async () => {
  vi.mocked(UserRepository.findById).mockResolvedValue({
    id: "user-1",
    name: "Sam",
  });

  const result = await getUser("user-1");

  expect(result.name).toBe("Sam");
  expect(UserRepository.findById).toHaveBeenCalledWith("user-1");
});
```

The sequence is:

1. `vi.mock()` replaces the real repository module.
2. `vi.fn()` supplies the fake `findById` function.
3. `vi.mocked()` gives TypeScript a mocked view of `findById`.
4. `mockResolvedValue()` defines what the fake function returns.
5. The test calls the production code and checks the result and interaction.

## Journal state-machine test

The journal state-machine test is located at:

```text
src/features/journal/server/journal-state-machine.test.ts
```

It tests the complete backend workflow as one connected sequence:

```text
Q1 → Q2 → generate Q3 → generate Q4 → fixed Q5
→ generate review → edit review → complete journal
```

This is broader than a normal unit test because it calls the real journal workflow, snapshot, and completion services together. It verifies that the workflow moves through its states correctly rather than checking only one isolated function.

The test verifies that:

- Q1 through Q5 remain available when the workflow snapshot is loaded again, which simulates refreshing and resuming.
- Questions cannot be answered out of order.
- Earlier answers become locked after the workflow advances.
- Repeating an identical submission is a safe retry.
- Successful retries do not create extra AI calls.
- Q3 is generated after Q2.
- Q4 is generated after Q3.
- The summary and mood are generated after Q5.
- Exactly three AI operations occur during a successful journal.
- The generated summary and mood can be edited before final completion.
- The final journal reaches the `completed` state.

### What is mocked

The test uses an in-memory representation of journal rows and mocks these external boundaries:

```text
Journal services → mocked repository → no real Neon database
Journal services → mocked AI service → no real Gemini request
```

The repository mock behaves like persistent storage for the duration of the test. This lets later workflow calls and snapshot reloads see questions and answers saved by earlier calls.

The AI mock returns predictable Q3, Q4, summary, and mood results. This keeps the test fast, repeatable, free of network failures, and free of API costs.

### Why it is not a full E2E test

The state-machine test is an end-to-end test of the backend **workflow logic**, but it is not a complete browser-to-database E2E test.

It does not verify:

- Real Neon database queries
- Real Gemini requests
- A running Next.js HTTP server
- Browser and frontend behavior
- Speech recognition
- Deployment environment variables

The test levels can be remembered like this:

| Test level         | What it verifies                                                    |
| ------------------ | ------------------------------------------------------------------- |
| Unit test          | One function or service in isolation                                |
| State-machine test | The complete journal workflow with mocked external boundaries       |
| Integration test   | Application code working with a real or dedicated test database/API |
| Full E2E test      | Browser → HTTP API → database → visible result                      |

The state-machine test gives strong confidence in sequencing and business rules. Integration and browser E2E tests are still needed later to verify the real external systems and user interface.

## Related commands

```powershell
pnpm test
pnpm test:watch
pnpm test:coverage
```

- `pnpm test` runs all tests once.
- `pnpm test:watch` reruns affected tests while code changes.
- `pnpm test:coverage` runs tests and produces a coverage report.

Current examples can be found in:

- `src/features/journal/server/journal-service.test.ts`
- `src/features/journal/server/journal-workflow-service.test.ts`
- `src/features/journal/server/journal-state-machine.test.ts`
- `src/app/api/journals/[id]/answers/route.test.ts`
