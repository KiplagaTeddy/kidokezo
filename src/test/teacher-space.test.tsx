import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TeacherSpace, TEACHER_PLAN_STORE_KEY } from "@/components/kidokezo/teacher-space";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TeacherSpace saved plans", () => {
  it("warns and blocks edits when saved plan data cannot be read", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => key === TEACHER_PLAN_STORE_KEY ? "{invalid json" : null,
      },
    });

    const markup = renderToStaticMarkup(<TeacherSpace />);

    expect(markup).toContain("Saved teacher plans could not be read");
    expect(markup).toContain("Reset saved plans");
    expect(markup).toContain("My classrooms");
    expect(markup).toContain("disabled=\"\"");
  });
});
