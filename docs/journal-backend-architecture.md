# Understanding the journal backend structure

Routes, controllers, services, repositories, and data sources appear in many backend codebases. Different projects may use different names, and sometimes their responsibilities overlap.

The easiest way to separate them is to ask:

- **Who makes the decisions?**
- **Who performs the operations?**

## 1. Overall architecture

A typical layered backend can look like this:

```text
Frontend
    Sends HTTP requests
        ↓
Route / Controller
    Handles HTTP requests and responses
        ↓
Service
    Makes business decisions and coordinates operations
        ↓
Repository
    Provides operations for accessing application data
        ↓
Data Source / Database Client
    Communicates with the concrete database or external system
        ↓
PostgreSQL
    Stores the data
```

This is a conceptual diagram, not a mandatory structure. Some applications do not have a separate controller, repository, or data-source class.

## 2. Route, service, repository, and data source

Imagine a user presses **Start journaling**.

### Route — How does the outside world communicate with us?

```ts
// src/app/api/journals/start/route.ts

export async function POST() {
  const userId = await getAuthenticatedUserId();

  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await startOrResumeJournal(userId);

  return Response.json(result, {
    status: result.resumed ? 200 : 201,
  });
}
```

The route knows about:

- HTTP methods such as `GET`, `POST`, and `DELETE`;
- request bodies, parameters, and headers;
- authentication and authorization at the request boundary;
- HTTP status codes;
- converting application errors into HTTP responses.

It generally should not know how a journal is stored in the database.

> If something changes because of the HTTP or API interface, it probably belongs in the route or controller.

### Service — What should the application do?

A service implements **business logic**: the rules describing how the application should behave.

The journal application has rules such as:

1. A user can have only one journal per UTC day.
2. Starting an existing journal should resume it.
3. Q1 and Q2 come from the daily question selection.
4. Q3 and Q4 are generated after the required earlier answers exist.
5. Q5 is fixed.
6. A journal can be completed only after all five questions are answered.

These are not HTTP rules or SQL rules. They are application-specific decisions.

```ts
// journal-service.ts

export async function startOrResumeJournal(userId: string) {
  const today = getCurrentUtcDate();
  const existingJournal = await JournalRepository.findByUserAndDate(
    userId,
    today,
  );

  if (existingJournal) {
    return {
      journal: existingJournal,
      resumed: true,
    };
  }

  const journal = await JournalRepository.createIfMissing(userId, today);

  return {
    journal,
    resumed: false,
  };
}
```

The service does not need to know whether the application uses PostgreSQL, MySQL, or MongoDB. It only knows that it must find or create a journal.

> If something changes because of a product requirement or business rule, it probably belongs in the service.

### Repository — How do we read and write application data?

A repository is an abstraction over data persistence. It provides meaningful data operations that the service can use.

```ts
// journal-repository.ts

export const JournalRepository = {
  async findByUserAndDate(userId: string, journalDate: string) {
    const [journal] = await db
      .select()
      .from(journals)
      .where(
        and(eq(journals.userId, userId), eq(journals.journalDate, journalDate)),
      )
      .limit(1);

    return journal ?? null;
  },

  async createIfMissing(userId: string, journalDate: string) {
    const [journal] = await db
      .insert(journals)
      .values({ userId, journalDate })
      .onConflictDoNothing()
      .returning();

    return journal ?? null;
  },
};
```

The repository knows:

- which database tables and columns exist;
- how to perform joins;
- how to insert and update records;
- how to write Drizzle queries;
- how to handle database conflicts.

It should not decide which journal question should be shown next.

> If something changes because of the database structure or query requirements, it probably belongs in the repository.

Database-level rules such as unique constraints, check constraints, and atomic updates still belong in the database and repository, even when they help enforce a business requirement.

### Data source — Where does the data actually come from?

The term **data source** is used differently across architectures.

In this project, it is effectively the configured Drizzle database connection:

```ts
// src/db/index.ts

const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql);
```

The repository imports and uses this `db` instance:

```ts
import { db } from "@/db";

export const JournalRepository = {
  async findById(id: string) {
    const [journal] = await db
      .select()
      .from(journals)
      .where(eq(journals.id, id))
      .limit(1);

    return journal ?? null;
  },
};
```

This project does not need a separate `JournalDataSource` class because the repository can use Drizzle directly.

More elaborate Clean Architecture projects sometimes create concrete data-source classes:

```ts
class PostgresJournalDataSource {
  async findById(id: string) {
    // Drizzle query
  }
}
```

That additional layer is useful when multiple databases, APIs, or storage systems must be combined. It would be unnecessary complexity for the journal application at its current size.

## 3. The simplest distinction to remember

| Layer              | Main question                                                      |
| ------------------ | ------------------------------------------------------------------ |
| Route / Controller | What HTTP request came in, and what response goes out?             |
| Service            | What needs to happen, and under which rules?                       |
| Repository         | What data needs to be retrieved, saved, or updated?                |
| Data Source        | Which database, API, or storage technology performs the operation? |

Another way to remember it:

```text
Service = WHAT and WHEN
Repository = HOW to persist or retrieve data
Data Source = FROM WHERE or THROUGH WHICH TECHNOLOGY
```

## 4. Example: submitting the answer to Q2

Suppose a user submits an answer to Q2. The application must:

1. Save the answer.
2. Check whether Q1 and Q2 are answered.
3. Generate Q3 with AI when both answers exist.
4. Store Q3.
5. Return Q3 to the frontend.

Each layer has a different responsibility.

### Route

- Receives the answer request.
- Validates the request body.
- Authenticates the user.
- Calls the service.
- Returns the service result as an HTTP response.

### Service

1. Requests the repository to save Q2's answer.
2. Requests the repository to load Q1 and Q2.
3. Verifies that both questions are answered.
4. Requests the AI provider to generate Q3.
5. Requests the repository to store Q3.
6. Returns the next workflow state.

### Journal repository

- Saves the answer.
- Loads the stored questions and answers.
- Checks whether Q3 already exists through a data query.
- Stores Q3 idempotently.

### AI provider

- Receives Q1 and Q2 as context.
- Generates one structured follow-up question.

### External systems

- PostgreSQL stores the journal data.
- Gemini performs the AI generation.

A simplified service could look like this:

```ts
// journal-workflow-service.ts

export async function submitAnswer(
  journalId: string,
  questionNumber: number,
  answer: string,
) {
  await JournalRepository.saveAnswer(journalId, questionNumber, answer);

  const answers = await JournalRepository.getAnswers(journalId);

  const hasAnsweredFirstTwo = [1, 2].every((number) =>
    answers.some(
      (item) =>
        item.questionNumber === number && Boolean(item.answerText?.trim()),
    ),
  );

  if (!hasAnsweredFirstTwo) {
    return { nextQuestion: null };
  }

  const existingQ3 = answers.find((item) => item.questionNumber === 3);

  if (existingQ3) {
    return { nextQuestion: existingQ3 };
  }

  const generatedQuestion = await JournalAiService.generateQuestion(answers);

  const q3 = await JournalRepository.saveQuestion(
    journalId,
    3,
    generatedQuestion,
  );

  return { nextQuestion: q3 };
}
```

The service coordinates the repository and AI provider because it owns the business workflow. Production code must also validate ownership, enforce question order, support safe retries, and protect against simultaneous requests generating the same next question.

## 5. What about controllers?

Express or NestJS projects often use this structure:

```text
journal/
├── journal.controller.ts
├── journal.service.ts
├── journal.repository.ts
└── journal.types.ts
```

An Express router might call a controller:

```ts
router.post("/journals/start", journalController.start);
```

The controller would handle the HTTP request and response:

```ts
export async function start(req, res) {
  const result = await journalService.start(req.user.id);
  res.status(201).json(result);
}
```

Next.js App Router already gives each endpoint a `route.ts`. That route performs most controller responsibilities, so an additional controller file is usually unnecessary.

## 6. Do we always need every layer?

No. Creating layers without a clear purpose is a common form of overengineering.

### Small application

```text
Route → Database
```

This can be acceptable for simple CRUD operations with almost no business logic.

### Growing application

```text
Route → Service → Repository → Database
```

This is useful when the application has workflows, conditional rules, several database operations, and code that should be tested separately.

### Complex application

```text
Controller → Use Case → Repository Interface → Data Source
```

This is useful when strict domain boundaries, multiple integrations, or replaceable infrastructure are required.

The journal application fits the **growing application** structure. It contains conditional question sequencing, persistence, AI generation, retry behavior, and final completion rules.

Repository interfaces, elaborate dependency injection, and separate database data-source classes are not necessary yet.

## 7. Practical folder structure

```text
src/
├── app/
│   └── api/
│       └── journals/
│           ├── start/
│           │   └── route.ts
│           └── [id]/
│               ├── answers/
│               │   └── route.ts
│               └── complete/
│                   └── route.ts
│
├── features/
│   └── journal/
│       ├── server/
│       │   ├── journal-service.ts
│       │   ├── journal-repository.ts
│       │   ├── daily-question-service.ts
│       │   ├── journal-ai-service.ts
│       │   └── journal-prompts.ts
│       ├── types.ts
│       ├── validation.ts
│       └── constants.ts
│
└── db/
    ├── index.ts
    └── schema.ts
```

Folder structure alone does not make the architecture good. The boundaries between the files are more important.

This is a warning sign when using a repository layer:

```ts
// journal-service.ts
await db.insert(journals).values(...);
```

The service is bypassing the repository and writing directly to the database.

This is another warning sign:

```ts
// journal-repository.ts
if (questionNumber === 2) {
  await generateAiQuestion();
}
```

The repository is making a workflow decision and calling AI instead of focusing on persistence.

## Key takeaway

The most important responsibility boundaries are:

- **The route owns HTTP communication.**
- **The service owns business decisions and workflow coordination.**
- **The repository owns persistence operations.**
- **The data source owns the concrete connection to an external system.**

Once responsibilities can be classified this way, layered Node.js backends become easier to navigate even when projects use different file names.
