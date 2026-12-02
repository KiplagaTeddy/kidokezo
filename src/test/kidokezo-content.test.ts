import { describe, expect, it } from "vitest";

import { lessonLibrary, practiceQuestions } from "@/components/kidokezo/kidokezo-content";

describe("lesson practice content", () => {
  it("offers a presentation-sized library across subjects and grades", () => {
    expect(lessonLibrary.length).toBeGreaterThanOrEqual(8);
    expect(new Set(lessonLibrary.map((lesson) => lesson.subject)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(lessonLibrary.map((lesson) => lesson.grade)).size).toBeGreaterThanOrEqual(2);
  });

  it("provides at least one valid quiz question for every lesson", () => {
    for (const lesson of lessonLibrary) {
      const questions = practiceQuestions[lesson.id];

      expect(questions, `${lesson.title} should have practice questions`).toBeDefined();
      if (!questions) continue;
      expect(questions.length).toBeGreaterThan(0);

      for (const question of questions) {
        expect(question.choices.length).toBeGreaterThanOrEqual(2);
        expect(question.choices).toContain(question.answer);
        expect(question.prompt.trim()).not.toBe("");
        expect(question.explanation.trim()).not.toBe("");
      }
    }
  });
});
