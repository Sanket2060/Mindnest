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
- `src/app/api/journals/[id]/answers/route.test.ts`
