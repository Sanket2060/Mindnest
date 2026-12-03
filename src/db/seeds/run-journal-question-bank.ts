import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function run() {
  const { seedJournalQuestionBank } = await import("./journal-question-bank");
  const result = await seedJournalQuestionBank();

  console.log(
    `Journal question seed complete: ${result.inserted} inserted, ${result.skipped} skipped.`,
  );
}

run().catch((error: unknown) => {
  console.error("Journal question seed failed:", error);
  process.exitCode = 1;
});
