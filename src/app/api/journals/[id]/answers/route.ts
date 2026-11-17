import { TEMPORARY_CURRENT_USER_ID } from "@/features/journal/constants";
import { JournalNotFoundError } from "@/features/journal/server/journal-service";
import {
  JournalWorkflowConflictError,
  submitJournalAnswer,
} from "@/features/journal/server/journal-workflow-service";
import { submitJournalAnswerSchema } from "@/features/journal/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validation = submitJournalAnswerSchema.safeParse(body);

    if (!validation.success) {
      return Response.json(
        { error: "Invalid input", details: validation.error.flatten() },
        { status: 400 },
      );
    }

    const result = await submitJournalAnswer(
      TEMPORARY_CURRENT_USER_ID,
      id,
      validation.data,
    );

    return Response.json(result);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    if (error instanceof JournalNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }

    if (error instanceof JournalWorkflowConflictError) {
      return Response.json({ error: error.message }, { status: 409 });
    }

    console.error("Failed to submit journal answer:", error);
    return Response.json(
      { error: "Failed to submit journal answer." },
      { status: 500 },
    );
  }
}
