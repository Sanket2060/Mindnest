import { ChevronDown } from "lucide-react";
import styles from "./landing-faq.module.css";

const questions = [
  {
    question: "What is Mindnest?",
    answer:
      "Mindnest is a voice-based journaling app that lets you talk about your day, reflect on your thoughts, and turn them into a personal journal you can come back to anytime.",
  },
  {
    question: "How does the voice journaling work?",
    answer:
      "Start a session and Mindnest will guide you with a thoughtful question. Tap the microphone, speak naturally, and stop when you’re ready. Your recording is transcribed into text, which you can review and edit before continuing. You can also type your answers.",
  },
  {
    question: "Is my data private and secure?",
    answer:
      "Your saved journals are linked to your account and are not publicly shared. Voice recordings are sent for transcription, and your responses are processed to create questions and a journal summary. Only share what you feel comfortable including in your journal.",
  },
  {
    question: "Can I edit or delete my journal entries?",
    answer:
      "You can edit your answers during a session and adjust your journal summary and mood before saving. Editing or deleting an already saved journal is not currently available in the journal interface.",
  },
  {
    question: "Can I search my past reflections?",
    answer:
      "You can revisit saved journals in your journal history. Keyword search and mood filters are being explored—the search section above is an interactive preview using example entries.",
  },
  {
    question: "Is Mindnest free to use?",
    answer:
      "You can currently try a journaling session without a payment or an account. Sign in when you’re ready to save your reflection and return to it later.",
  },
];

export function LandingFaq() {
  return (
    <section id="faq" className={styles.section} aria-labelledby="faq-title">
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Get to know Mindnest</p>
        <h2 id="faq-title">Frequently asked questions.</h2>
        <p className={styles.subtitle}>
          Everything you might be wondering about Mindnest.
        </p>
      </header>
      <div className={styles.panel}>
        {questions.map(({ question, answer }, index) => (
          <details
            key={question}
            name="mindnest-faq"
            className={styles.item}
            open={index === 0}
          >
            <summary>
              <h3>{question}</h3>
              <ChevronDown size={25} strokeWidth={1.7} aria-hidden="true" />
            </summary>
            <div className={styles.answer}>
              <p>{answer}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
