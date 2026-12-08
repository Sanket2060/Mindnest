import { BreathingLoader } from "@/components/ui/breathing-loader";

export function JournalLoading({ active }: { active: boolean }) {
  return <BreathingLoader active={active} />;
}
