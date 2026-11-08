"use client";

import { useState } from "react";
import { Pencil, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AIQuestionProps {
  question: string;
  transcript: string | null;
  onTranscriptConfirm: (text: string) => void;
}

export function AIQuestion({
  question,
  transcript,
  onTranscriptConfirm,
}: AIQuestionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(transcript ?? "");

  const handleSave = () => {
    setIsEditing(false);
    onTranscriptConfirm(editedText);
  };

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-md mx-auto">
      {/* AI Question */}
      <div className="text-center animate-journal-fade-in">
        <p className="text-xl sm:text-2xl font-medium text-foreground leading-relaxed">
          {question}
        </p>
      </div>

      {/* Transcript */}
      {transcript && (
        <div className="w-full animate-journal-slide-up">
          <div className="relative bg-card border border-border rounded-xl p-5">
            {/* Edit button */}
            <button
              onClick={() => {
                if (isEditing) {
                  handleSave();
                } else {
                  setEditedText(transcript);
                  setIsEditing(true);
                }
              }}
              className="absolute top-3 right-3 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label={isEditing ? "Save edits" : "Edit transcript"}
            >
              {isEditing ? (
                <Check className="size-3.5" />
              ) : (
                <Pencil className="size-3.5" />
              )}
            </button>

            {isEditing ? (
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="w-full bg-transparent text-sm text-foreground leading-relaxed resize-none outline-none min-h-[80px]"
                autoFocus
              />
            ) : (
              <p className="text-sm text-foreground/80 leading-relaxed pr-6">
                &ldquo;{transcript}&rdquo;
              </p>
            )}
          </div>

          {/* Continue button */}
          {!isEditing && (
            <div className="flex justify-center mt-4">
              <Button
                onClick={() => onTranscriptConfirm(transcript)}
                className="h-9 px-5 gap-1.5"
              >
                Continue
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
