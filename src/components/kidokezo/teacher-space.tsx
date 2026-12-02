import { useEffect, useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lessonLibrary, practiceQuestions } from "@/components/kidokezo/kidokezo-content";

/**
 * Teacher space: a personal lesson planner.
 * Plans are stored on this device only. It does not read any learner's progress
 * and does not share anything with students (no classroom model exists yet).
 */

type Plan = { id: string; lessonId: string; group: string; date: string };
type LoadedPlans = { plans: Plan[]; canWrite: boolean; needsReset: boolean; warning: string };

export const TEACHER_PLAN_STORE_KEY = "kidokezo.teacherPlans";

function todayISO(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isValidPlanDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function isPlan(value: unknown): value is Plan {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.lessonId === "string" &&
    lessonLibrary.some((lesson) => lesson.id === candidate.lessonId) &&
    typeof candidate.group === "string" &&
    candidate.group.trim().length > 0 &&
    candidate.group.length <= 60 &&
    typeof candidate.date === "string" &&
    isValidPlanDate(candidate.date)
  );
}

function loadPlans(): LoadedPlans {
  if (typeof window === "undefined") return { plans: [], canWrite: false, needsReset: false, warning: "" };

  let stored: string | null;
  try {
    stored = window.localStorage.getItem(TEACHER_PLAN_STORE_KEY);
  } catch {
    return {
      plans: [],
      canWrite: false,
      needsReset: true,
      warning: "Saved teacher plans could not be read. They have not been changed. Reset saved plans to continue planning.",
    };
  }

  if (stored === null) return { plans: [], canWrite: true, needsReset: false, warning: "" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return {
      plans: [],
      canWrite: false,
      needsReset: true,
      warning: "Saved teacher plans could not be read. They have not been changed. Reset saved plans to continue planning.",
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      plans: [],
      canWrite: false,
      needsReset: true,
      warning: "Saved teacher plans could not be read. They have not been changed. Reset saved plans to continue planning.",
    };
  }

  const ids = new Set<string>();
  const plans = parsed.filter((candidate): candidate is Plan => {
    if (!isPlan(candidate) || ids.has(candidate.id)) return false;
    ids.add(candidate.id);
    return true;
  });
  if (plans.length !== parsed.length) {
    return {
      plans,
      canWrite: false,
      needsReset: true,
      warning: "Some saved teacher plans could not be read. Your saved data is unchanged. Reset saved plans to continue planning.",
    };
  }
  return { plans, canWrite: true, needsReset: false, warning: "" };
}

function downloadText(name: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function planText(plan: Plan): string {
  const lesson = lessonLibrary.find((l) => l.id === plan.lessonId);
  if (!lesson) return "";
  const lines: string[] = [
    "Teaching plan",
    `Group: ${plan.group}`,
    `Date: ${plan.date}`,
    "",
    `Lesson: ${lesson.title}`,
    `${lesson.subject} · ${lesson.grade} · about ${lesson.duration} minutes`,
    "",
  ];
  lesson.sections.forEach((section, i) => {
    lines.push(`${i + 1}. ${section.title}`);
    section.paragraphs.forEach((p) => lines.push(p));
    lines.push(`Key idea: ${section.keyIdea}`, "");
  });
  const questions = practiceQuestions[lesson.id] ?? [];
  questions.forEach((q, i) => {
    lines.push(`Practice question ${i + 1}: ${q.prompt}`);
    q.choices.forEach((c, j) => lines.push(`  ${String.fromCharCode(65 + j)}. ${c}`));
    lines.push(`Answer: ${q.answer}`, `Why: ${q.explanation}`, "");
  });
  return lines.join("\n");
}

export function TeacherSpace() {
  const [initialLoad] = useState(loadPlans);
  const [plans, setPlans] = useState<Plan[]>(initialLoad.plans);
  const [lessonId, setLessonId] = useState(lessonLibrary[0]?.id ?? "");
  const [group, setGroup] = useState("");
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState<"group" | "date" | null>(null);
  const [status, setStatus] = useState("");
  const [storageWarning, setStorageWarning] = useState(initialLoad.warning);
  const [canWritePlans, setCanWritePlans] = useState(initialLoad.canWrite);
  const [needsPlanReset, setNeedsPlanReset] = useState(initialLoad.needsReset);
  const [plansDirty, setPlansDirty] = useState(false);

  useEffect(() => {
    if (!plansDirty || !canWritePlans) return;
    try {
      window.localStorage.setItem(TEACHER_PLAN_STORE_KEY, JSON.stringify(plans));
    } catch {
      // oxlint-disable-next-line react/set-state-in-effect -- Surface storage failures to the teacher.
      setStorageWarning("This browser could not save plans. They will be lost when you close or reload it.");
    }
  }, [canWritePlans, plans, plansDirty]);

  const sorted = useMemo(
    () => [...plans].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
    [plans],
  );

  const addPlan = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canWritePlans) return;
    const cleanGroup = group.trim().slice(0, 60);
    if (!cleanGroup) {
      setError("Please write a class or group name.");
      setErrorField("group");
      return;
    }
    if (!isValidPlanDate(date)) {
      setError("Please choose a valid date.");
      setErrorField("date");
      return;
    }
    setError("");
    setErrorField(null);
    setStorageWarning("");
    setPlansDirty(true);
    setPlans((current) => [...current, { id: newId(), lessonId, group: cleanGroup, date }]);
    setGroup("");
    setStatus("Plan added.");
  };

  const resetSavedPlans = () => {
    if (!window.confirm("Replace unreadable saved teacher plans with an empty list? This cannot be undone.")) return;
    try {
      window.localStorage.setItem(TEACHER_PLAN_STORE_KEY, "[]");
      setPlans([]);
      setPlansDirty(false);
      setCanWritePlans(true);
      setNeedsPlanReset(false);
      setStorageWarning("");
      setStatus("Saved plans reset.");
    } catch {
      setStorageWarning("This browser could not reset saved plans. Clear this site's storage in browser settings before continuing.");
    }
  };

  return (
    <div className="settings-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">TEACHER SPACE</p>
          <h1>Plan a lesson.</h1>
          <p className="page-subtitle">
            A personal planner. Plans stay on this device. This is not a classroom tool, and it
            does not show any learner’s progress.
          </p>
        </div>
      </header>

      <section className="settings-section" aria-labelledby="plan-form-title">
        <h2 id="plan-form-title">New plan</h2>
        <form className="learner-form" onSubmit={addPlan} noValidate>
          <label htmlFor="plan-lesson">Lesson</label>
          <select
            id="plan-lesson"
            className="learner-grade-select"
            value={lessonId}
            disabled={!canWritePlans}
            onChange={(event) => {
              setLessonId(event.target.value);
              setError("");
              setErrorField(null);
            }}
          >
            {lessonLibrary.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>

          <label htmlFor="plan-group">Class or group</label>
          <Input
            id="plan-group"
            value={group}
            maxLength={60}
            placeholder="For example: Class 4"
            disabled={!canWritePlans}
            aria-invalid={errorField === "group" || undefined}
            aria-describedby={errorField === "group" ? "plan-error" : undefined}
            onChange={(event) => {
              setGroup(event.target.value);
              setError("");
              setErrorField(null);
            }}
          />

          <label htmlFor="plan-date">Date</label>
          <Input
            id="plan-date"
            type="date"
            value={date}
            disabled={!canWritePlans}
            aria-invalid={errorField === "date" || undefined}
            aria-describedby={errorField === "date" ? "plan-error" : undefined}
            onChange={(event) => {
              setDate(event.target.value);
              setError("");
              setErrorField(null);
            }}
          />

          {error ? (
            <p id="plan-error" className="learner-form-error" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="primary-action" disabled={!canWritePlans}>
            <Plus aria-hidden="true" /> Add plan
          </Button>
        </form>
      </section>

      <section className="settings-section" aria-labelledby="plans-title">
        <h2 id="plans-title">My plans</h2>
        {storageWarning ? <p className="learner-form-error" role="alert">{storageWarning}</p> : null}
        {needsPlanReset ? (
          <Button type="button" variant="outline" onClick={resetSavedPlans}>Reset saved plans</Button>
        ) : null}
        {sorted.length === 0 ? (
          <p className="soft-note">No plans yet. Add your first one above.</p>
        ) : (
          <ul className="completed-list">
            {sorted.map((plan) => {
              const lesson = lessonLibrary.find((l) => l.id === plan.lessonId);
              if (!lesson) return null;
              return (
                <li key={plan.id}>
                  <span className="completed-copy">
                    <strong>{lesson.title}</strong>
                    <span>
                      {plan.group} · {plan.date}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      downloadText(`kidokezo-plan-${plan.date}.txt`, planText(plan));
                      setStatus("Plan downloaded as a text file.");
                    }}
                  >
                    <Download aria-hidden="true" /> Export text
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!canWritePlans}
                    aria-label={`Remove plan for ${lesson.title}, ${plan.group}`}
                    onClick={() => {
                      setStorageWarning("");
                      setPlansDirty(true);
                      setPlans((current) => current.filter((p) => p.id !== plan.id));
                      setStatus("Plan removed.");
                    }}
                  >
                    <Trash2 aria-hidden="true" /> Remove
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="visually-hidden" role="status" aria-live="polite">
          {status}
        </p>
      </section>
    </div>
  );
}