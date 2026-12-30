
import { Category, ExtractedItem } from "./types";

// Local rule-based extractor. No paid AI API is required.
const TERMS: Record<Category, string[]> = {
  skill: [
    "TypeScript",
    "JavaScript",
    "Python",
    "Java",
    "Node.js",
    "Nodejs",
    "SQL",
    "React",
    "HTML",
    "CSS",
    "C++",
    "Machine Learning",
    "Communication"
  ],

  interest: [
    "Artificial Intelligence",
    "Web Development",
    "Cybersecurity",
    "Data Science",
    "Biology",
    "Robotics",
    "Cloud Computing"
  ],

  project: [
    "Discord bot",
    "Weather App",
    "Chatbot",
    "Portfolio Website",
    "E-commerce Website",
    "Todo App"
  ],

  experience: [
    "Biology Club",
    "Coding Club",
    "Volunteering",
    "Hackathon",
    "Internship",
    "Freelance Work"
  ],

  goal: [
    "Backend Developer",
    "Frontend Developer",
    "Software Engineer",
    "Data Scientist",
    "Remote Backend Internship",
    "Remote Internship",
    "Backend Internship",
    "Web Developer"
  ]
};

const clean = (s: string) =>
  s.trim().replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ");

export const normalize = (s: string) =>
  clean(s).toLowerCase().replace(/[^a-z0-9+#. ]/g, "").replace(/\s+/g, " ");

export function extractProfileItems(note: string): ExtractedItem[] {
  const lower = note.toLowerCase();

  const found: ExtractedItem[] = [];
  const seen = new Set<string>();

  // Detect language indicating a future goal.
  const futureGoalMention =
    /\b(want|wants|hope|hopes|aim|aims|looking|seeking|apply|applying|plan|planning|wish|wishes)\b/i.test(lower);

  for (const category of Object.keys(TERMS) as Category[]) {
    for (const term of TERMS[category]) {

      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const match = new RegExp(
        `(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`,
        "i"
      ).test(lower);

      if (!match) continue;

      // Don't classify a future internship goal as past experience.
      if (
        category === "experience" &&
        term.toLowerCase() === "internship" &&
        futureGoalMention
      ) {
        continue;
      }

      // Prefer longer matching phrases over shorter contained phrases.
      const isContainedInLongerMatch = TERMS[category].some(other =>
        other.length > term.length &&
        other.toLowerCase().includes(term.toLowerCase()) &&
        new RegExp(
          `(^|[^a-z0-9])${other.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`,
          "i"
        ).test(lower)
      );

      if (isContainedInLongerMatch) continue;

      const action =
        category === "experience" &&
        /\b(stopped|quit|left|dropped|no longer)\b/i.test(lower)
          ? "remove"
          : "add";

      const key = `${category}:${normalize(term)}`;

      if (!seen.has(key)) {
        found.push({
          category,
          value: term,
          action
        });

        seen.add(key);
      }
    }
  }

  // Extract projects described with words like built or created.
  const built = note.match(
    /\b(?:built|created|developed|made)\s+(?:a|an)\s+([a-z0-9][a-z0-9 -]{1,45}?)(?=\s+(?:in|using|with|and|for|that)\b|[.!?,;]|$)/i
  );

  if (built?.[1]) {
    const value = clean(built[1]);

    if (
      value.length >= 3 &&
      !seen.has(`project:${normalize(value)}`)
    ) {
      found.push({
        category: "project",
        value,
        action: "add"
      });
    }
  }

  return found;
}
