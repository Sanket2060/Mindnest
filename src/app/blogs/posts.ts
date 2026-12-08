export const posts = [
  {
    slug: "when-you-dont-know-what-to-write",
    category: "Getting started",
    title: "When you don’t know what to write",
    excerpt:
      "A blank page can feel surprisingly loud. Here are a few gentle ways to begin with what is already on your mind.",
    sections: [
      {
        heading: "Start smaller than you think",
        paragraphs: [
          "A journal entry does not need a good opening line. You can begin with one plain sentence: “Today felt busy,” or “I’m not sure what I’m feeling yet.” That is enough to get started.",
          "If words feel hard to find, try saying your answer out loud. Often the first honest sentence appears when you stop trying to make it sound polished.",
        ],
      },
      {
        heading: "Notice one small moment",
        paragraphs: [
          "Think back over the day and pick a moment that stayed with you. It might be a conversation, a quiet walk, or something that made you pause. Describe what happened before you try to explain what it meant.",
          "You can ask yourself: What did I notice? How did I feel then? How do I feel about it now?",
        ],
      },
      {
        heading: "Let a few lines be enough",
        paragraphs: [
          "Some days call for a page. Other days call for three lines. Both count as reflection. The point is to make a little room for your thoughts, not to produce a perfect record.",
        ],
      },
    ],
  },
  {
    slug: "five-questions-for-the-end-of-the-day",
    category: "Reflection",
    title: "Five questions for the end of the day",
    excerpt:
      "A simple set of prompts to help you look back, notice what mattered, and close the day with a clearer mind.",
    sections: [
      {
        heading: "Give the day a little space",
        paragraphs: [
          "You do not have to replay everything that happened. A few thoughtful questions can help you choose what deserves your attention.",
          "Take these slowly. Skip any that do not fit today.",
        ],
      },
      {
        heading: "Try these prompts",
        paragraphs: [
          "1. What moment stayed with me today?",
          "2. What felt easy, and what felt difficult?",
          "3. Was there something I needed but did not ask for?",
          "4. What did I learn about myself?",
          "5. What would I like to carry into tomorrow?",
        ],
      },
      {
        heading: "End without a verdict",
        paragraphs: [
          "Your answers do not need to prove the day was good or bad. They can simply describe it. Sometimes that is the most useful kind of clarity.",
        ],
      },
    ],
  },
  {
    slug: "making-room-for-mixed-feelings",
    category: "Everyday thoughts",
    title: "Making room for mixed feelings",
    excerpt:
      "You can be grateful and tired, hopeful and unsure. Your journal has room for more than one feeling at a time.",
    sections: [
      {
        heading: "More than one thing can be true",
        paragraphs: [
          "A day can hold a good conversation and a hard moment. You might feel proud of what you did and still wish some things had gone differently. Writing both down can make your reflection more honest.",
        ],
      },
      {
        heading: "Name the feelings separately",
        paragraphs: [
          "Try completing two sentences: “One part of me feels…” and “Another part of me feels…” You do not need to choose which part is right.",
          "If a feeling is difficult to name, describe where it showed up in your day or what you wanted in that moment.",
        ],
      },
      {
        heading: "Leave room to change",
        paragraphs: [
          "How you feel right now is worth recording, even if it changes tomorrow. A journal can hold an honest snapshot without asking you to have everything figured out.",
        ],
      },
    ],
  },
] as const;

export function getPost(slug: string) {
  return posts.find((post) => post.slug === slug);
}
