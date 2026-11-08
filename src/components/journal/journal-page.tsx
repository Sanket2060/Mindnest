"use client";

import { useState, useCallback, useMemo } from "react";
import { History, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceRecorder } from "./voice-recorder";
import { AIQuestion } from "./ai-question";
import { SessionProgress } from "./session-progress";
import { SessionCompletion } from "./session-completion";
import { JournalResult } from "./journal-result";
import { JournalHistory } from "./journal-history";

const QUESTIONS = [
  "How was your day overall?",
  "What was something that made you feel good today?",
  "Was there anything that felt difficult or stressful?",
  "Is there anything you want to remember about today?",
  "What are you grateful for from today?",
];

const MOCK_JOURNALS = [
  {
    id: "j-1",
    date: "2026-09-15",
    preview:
      "Today was mostly about finishing a project I have been working on for a while. It felt really good to finally cross that off my list.",
    content:
      "Today was mostly about finishing a project I have been working on for a while. It felt really good to finally cross that off my list and see it come together.\n\nI spent some time with family in the evening and it was nice to just slow down and be present with them. We had a simple dinner and talked about nothing in particular.\n\nThere was a moment where I felt a bit overwhelmed, but I took a few deep breaths and it passed. I am learning to manage stress better day by day.",
    mood: 7,
    stress: 5,
    themes: ["Work", "Family", "Growth"],
  },
  {
    id: "j-2",
    date: "2026-09-14",
    preview:
      "I went for a walk this afternoon and the weather was perfect. Sometimes the simplest things make the biggest difference.",
    content:
      "I went for a walk this afternoon and the weather was perfect. Sometimes the simplest things make the biggest difference in how the day feels.\n\nI had a good conversation with a friend about what matters most to us. It reminded me why I value these relationships so much.\n\nOverall a quiet day, but a good one. I want to remember that feeling of contentment.",
    mood: 6,
    stress: 3,
    themes: ["Friends", "Nature", "Reflection"],
  },
  {
    id: "j-3",
    date: "2026-09-13",
    preview:
      "A challenging day at work, but I managed to stay grounded. I am proud of how I handled the situation.",
    content:
      "A challenging day at work, but I managed to stay grounded. I am proud of how I handled the situation even when things felt uncertain.\n\nI learned something new today about how I respond under pressure. It was not easy, but I think I am growing from it.\n\nI want to remember that tough days do not define me. What matters is how I show up for myself and others.",
    mood: 5,
    stress: 7,
    themes: ["Work", "Learning", "Self-awareness"],
  },
];

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function generateJournalContent(answers: string[]) {
  const paragraphs = answers
    .filter((a) => a.trim())
    .map((answer) => answer.trim());
  return paragraphs.join("\n\n");
}

function generateThemes(answers: string[]) {
  const themeMap: Record<string, string[]> = {
    work: ["Work", "Career"],
    project: ["Work", "Projects"],
    family: ["Family"],
    friend: ["Friends"],
    walk: ["Nature", "Wellness"],
    weather: ["Nature"],
    stressed: ["Stress", "Self-awareness"],
    overwhelmed: ["Stress", "Growth"],
    grateful: ["Gratitude"],
    remember: ["Reflection"],
    happy: ["Joy"],
    good: ["Positivity"],
    learned: ["Learning"],
    difficult: ["Challenge", "Growth"],
  };

  const combined = answers.join(" ").toLowerCase();
  const found = new Set<string>();

  for (const [keyword, themes] of Object.entries(themeMap)) {
    if (combined.includes(keyword)) {
      themes.forEach((t) => found.add(t));
    }
  }

  if (found.size === 0) return ["Reflection"];
  return Array.from(found).slice(0, 4);
}

function generateMood(answers: string[]): number {
  const combined = answers.join(" ").toLowerCase();
  let score = 6;
  const positives = ["good", "happy", "great", "wonderful", "nice", "enjoy", "love", "grateful", "thankful"];
  const negatives = ["bad", "stressed", "difficult", "hard", "overwhelmed", "anxious", "sad", "tough"];

  for (const word of positives) {
    if (combined.includes(word)) score += 0.5;
  }
  for (const word of negatives) {
    if (combined.includes(word)) score -= 0.5;
  }

  return Math.min(10, Math.max(1, Math.round(score)));
}

function generateStress(answers: string[]): number {
  const combined = answers.join(" ").toLowerCase();
  let score = 4;
  const stressWords = ["stressed", "overwhelmed", "anxious", "difficult", "hard", "pressure", "tough", "worry"];
  const calmWords = ["calm", "relaxed", "peaceful", "quiet", "easy", "gentle", "slow"];

  for (const word of stressWords) {
    if (combined.includes(word)) score += 0.8;
  }
  for (const word of calmWords) {
    if (combined.includes(word)) score -= 0.6;
  }

  return Math.min(10, Math.max(1, Math.round(score)));
}

export function JournalPage() {
  const [view, setView] = useState<"session" | "result" | "history">("session");
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [journals, setJournals] = useState(MOCK_JOURNALS);
  const [selectedJournalId, setSelectedJournalId] = useState<string | null>(null);
  const [sessionComplete, setSessionComplete] = useState(false);

  const sessionPhase: "active" | "processing" | "complete" = useMemo(() => {
    if (sessionComplete) return "complete";
    if (currentTranscript !== null) return "active";
    return "active";
  }, [sessionComplete, currentTranscript]);

  const handleTranscript = useCallback((text: string) => {
    setCurrentTranscript(text);
  }, []);

  const handleContinue = useCallback(() => {
    if (currentTranscript === null) return;

    const newAnswers = [...answers, currentTranscript];
    setAnswers(newAnswers);
    setCurrentTranscript(null);

    if (currentQuestion < QUESTIONS.length - 1) {
      // Brief transition before next question
      setSessionComplete(false);
      setTimeout(() => {
        setCurrentQuestion((prev) => prev + 1);
      }, 400);
    } else {
      // Session complete
      setTimeout(() => {
        setSessionComplete(true);
      }, 400);
    }
  }, [currentTranscript, answers, currentQuestion]);

  const handleViewJournal = useCallback(() => {
    setView("result");
  }, []);

  const handleDone = useCallback(() => {
    // Save current session as a journal entry
    const today = new Date().toISOString().split("T")[0];
    const content = generateJournalContent(answers);
    const newJournal = {
      id: `j-${Date.now()}`,
      date: today,
      preview: answers[0]?.slice(0, 120) ?? "A quiet moment of reflection.",
      content,
      mood: generateMood(answers),
      stress: generateStress(answers),
      themes: generateThemes(answers),
    };
    setJournals((prev) => [newJournal, ...prev]);
    setSelectedJournalId(newJournal.id);
    setView("result");
  }, [answers]);

  const handleBackToSession = useCallback(() => {
    setView("session");
    setSelectedJournalId(null);
  }, []);

  const handleSelectJournal = useCallback((id: string) => {
    setSelectedJournalId(id);
    setView("result");
    setHistoryOpen(false);
  }, []);

  const selectedJournal = useMemo(() => {
    if (selectedJournalId) {
      return journals.find((j) => j.id === selectedJournalId) ?? null;
    }
    // Generate from current session
    if (answers.length > 0) {
      const today = new Date().toISOString().split("T")[0];
      return {
        id: "current",
        date: today,
        content: generateJournalContent(answers),
        mood: generateMood(answers),
        stress: generateStress(answers),
        themes: generateThemes(answers),
      };
    }
    return null;
  }, [selectedJournalId, journals, answers]);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex h-screen bg-background">
      {/* History panel */}
      <JournalHistory
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        journals={journals}
        onSelect={handleSelectJournal}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="px-5 py-4 border-b border-border sm:px-6 sm:py-5">
          <div className="max-w-2xl mx-auto flex items-center justify-between">
            <div>
              <h1 className="text-base font-medium text-foreground">
                Journal
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Take a moment to reflect on your day.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground hidden sm:block">
                {today}
              </span>
              {view === "result" && (
                <Button
                  onClick={handleBackToSession}
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground"
                  aria-label="Back to session"
                >
                  <ArrowLeft className="size-4" />
                </Button>
              )}
              <Button
                onClick={() => setHistoryOpen(true)}
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground"
                aria-label="Journal history"
              >
                <History className="size-4" />
              </Button>
            </div>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 overflow-y-auto">
          {view === "result" && selectedJournal ? (
            <JournalResult
              journal={{
                date: selectedJournal.date,
                content: selectedJournal.content,
                mood: selectedJournal.mood,
                stress: selectedJournal.stress,
                themes: selectedJournal.themes,
              }}
              onBack={handleBackToSession}
            />
          ) : sessionComplete ? (
            <SessionCompletion
              onViewJournal={handleViewJournal}
              onDone={handleDone}
            />
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-8">
              <div className="w-full max-w-md mx-auto flex flex-col items-center gap-10">
                {/* Today's Reflection label */}
                <div className="text-center animate-journal-fade-in">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                    Today&apos;s Reflection
                  </p>
                  <p className="text-xs text-muted-foreground/60">{today}</p>
                </div>

                {/* Progress */}
                <SessionProgress
                  current={currentQuestion}
                  total={QUESTIONS.length}
                />

                {/* Question + Voice */}
                <AIQuestion
                  question={QUESTIONS[currentQuestion]}
                  transcript={currentTranscript}
                  onTranscriptConfirm={handleContinue}
                />

                {currentTranscript === null && (
                  <VoiceRecorder
                    onTranscript={handleTranscript}
                    disabled={sessionComplete}
                  />
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
