import type { JournalMoodRating } from "@/features/journal/constants";

export const JOURNAL_MOOD_OPTIONS: Array<{
  value: JournalMoodRating;
  label: string;
  symbol: string;
}> = [
  { value: 1, label: "Very low", symbol: "😞" },
  { value: 2, label: "Low", symbol: "🙁" },
  { value: 3, label: "Neutral", symbol: "😐" },
  { value: 4, label: "Good", symbol: "🙂" },
  { value: 5, label: "Great", symbol: "😄" },
];

type MoodSelectorProps = {
  value: JournalMoodRating | null;
  onChangeAction: (value: JournalMoodRating) => void;
  disabled?: boolean;
};

export function MoodSelector({
  value,
  onChangeAction,
  disabled = false,
}: MoodSelectorProps) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold">
        How did today feel overall?
      </legend>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Choose the feeling that best matches your day.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {JOURNAL_MOOD_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              className={`flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-2 py-3 text-center transition-colors last:col-span-2 focus-within:ring-2 focus-within:ring-ring/40 focus-within:ring-offset-2 focus-within:ring-offset-card sm:last:col-span-1 ${
                selected
                  ? "border-primary bg-primary/8 text-foreground"
                  : "bg-background text-muted-foreground hover:border-primary/40 hover:bg-primary/5"
              } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type="radio"
                name="journal-mood"
                value={option.value}
                checked={selected}
                onChange={() => onChangeAction(option.value)}
                className="sr-only"
              />
              <span className="text-xl" aria-hidden="true">
                {option.symbol}
              </span>
              <span className="mt-1.5 text-xs font-medium">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
