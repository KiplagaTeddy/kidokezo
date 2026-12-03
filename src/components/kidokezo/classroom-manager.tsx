import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Classroom, ClassroomDetails, ClassroomMember } from "../../../shared/classroom";
import { lessonLibrary } from "@/components/kidokezo/kidokezo-content";
import {
  addClassroomLearner,
  createClassroom,
  deleteClassroom,
  getClassroom,
  getClassrooms,
  removeClassroomLearner,
  renameClassroom,
  updateClassroomLearner,
} from "@/lib/classroom-client";

function MemberEditor({
  classroomId,
  member,
  onSaved,
  onRemove,
}: {
  classroomId: string;
  member: ClassroomMember;
  onSaved: (updated: ClassroomMember) => void;
  onRemove: () => void;
}) {
  const [name, setName] = useState(member.learner.name);
  const [grade, setGrade] = useState(member.learner.grade);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const completedLessons = member.learner.completedLessons.map((id) =>
    lessonLibrary.find((lesson) => lesson.id === id)?.title ?? id,
  );
  const sectionProgress = Object.entries(member.learner.lessonProgress ?? {}).map(
    ([id, section]) => `${lessonLibrary.find((lesson) => lesson.id === id)?.title ?? id}: section ${section + 1}`,
  );
  const quizResults = Object.entries(member.learner.quizResults ?? {}).map(
    ([id, result]) =>
      `${lessonLibrary.find((lesson) => lesson.id === id)?.title ?? id}: ${result.latestScore}/${result.total} latest, ${result.bestScore}/${result.total} best (${result.attempts} attempts)`,
  );

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    const result = await updateClassroomLearner(classroomId, member, name.trim(), grade.trim());
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSaved(result.value);
  };

  return (
    <li>
      <form className="learner-form" onSubmit={save}>
        <label htmlFor={`member-name-${member.accountId}`}>Learner nickname</label>
        <Input
          id={`member-name-${member.accountId}`}
          value={name}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
        />
        <label htmlFor={`member-grade-${member.accountId}`}>Grade</label>
        <Input
          id={`member-grade-${member.accountId}`}
          value={grade}
          maxLength={30}
          onChange={(event) => setGrade(event.target.value)}
        />
        <p className="soft-note">
          {member.learner.completedLessons.length} lessons completed ·{" "}
          {Object.keys(member.learner.quizResults ?? {}).length} quiz records ·{" "}
          {member.learner.weeklyMinutes.reduce((sum, minutes) => sum + minutes, 0)} estimated minutes this week
        </p>
        {completedLessons.length > 0 ? <p className="soft-note">Completed: {completedLessons.join(", ")}</p> : null}
        {sectionProgress.length > 0 ? <p className="soft-note">Sections reached: {sectionProgress.join(", ")}</p> : null}
        {quizResults.length > 0 ? <p className="soft-note">Quiz results: {quizResults.join("; ")}</p> : null}
        {error ? <p className="learner-form-error" role="alert">{error}</p> : null}
        <Button type="submit" variant="outline" disabled={busy}>
          Save nickname and grade
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={onRemove}>
          Remove from classroom
        </Button>
      </form>
    </li>
  );
}

export function ClassroomManager() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [details, setDetails] = useState<ClassroomDetails | null>(null);
  const [className, setClassName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [learnerUsername, setLearnerUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    getClassrooms().then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setClassrooms(result.value);
      if (result.value[0]) {
        setSelectedId(result.value[0].id);
        setRenameValue(result.value[0].name);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    getClassroom(selectedId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setError(result.error);
        setDetails(null);
        return;
      }
      setError("");
      setDetails(result.value);
      setRenameValue(result.value.classroom.name);
      setClassrooms((current) =>
        current.map((classroom) =>
          classroom.id === result.value.classroom.id ? result.value.classroom : classroom,
        ),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [detailRefresh, selectedId]);

  const selectedClassroom = useMemo(
    () => classrooms.find((classroom) => classroom.id === selectedId) ?? null,
    [classrooms, selectedId],
  );

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setStatus("");
    setBusy(true);
    const result = await createClassroom(className.trim());
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setClassrooms((current) => [...current, result.value]);
    setClassName("");
    setDetails(null);
    setSelectedId(result.value.id);
    setStatus("Classroom created.");
  };

  const rename = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedClassroom) return;
    setError("");
    setStatus("");
    setBusy(true);
    const result = await renameClassroom(selectedClassroom.id, renameValue.trim());
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setClassrooms((current) =>
      current.map((classroom) => classroom.id === result.value.id ? result.value : classroom),
    );
    setDetails((current) => current ? { ...current, classroom: result.value } : current);
    setStatus("Classroom renamed.");
  };

  const removeClassroom = async () => {
    if (!selectedClassroom) return;
    if (!window.confirm(`Delete "${selectedClassroom.name}"? Learner accounts and their data will not be deleted.`)) return;
    setError("");
    setStatus("");
    setBusy(true);
    const result = await deleteClassroom(selectedClassroom.id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const remaining = classrooms.filter((classroom) => classroom.id !== selectedClassroom.id);
    setClassrooms(remaining);
    setSelectedId(remaining[0]?.id ?? "");
    setDetails(null);
    setStatus("Classroom deleted. Learner accounts and their data were unchanged.");
  };

  const addLearner = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedClassroom) return;
    setError("");
    setStatus("");
    setBusy(true);
    const result = await addClassroomLearner(selectedClassroom.id, learnerUsername.trim());
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDetails((current) => current
      ? { ...current, members: [...current.members, result.value] }
      : current);
    setLearnerUsername("");
    setStatus("Learner added. Their account profile is now visible in this classroom.");
  };

  const saveMember = (updated: ClassroomMember) => {
    setDetails((current) => current
      ? {
          ...current,
          members: current.members.map((member) =>
            member.accountId === updated.accountId ? updated : member,
          ),
        }
      : current);
    setStatus("Learner nickname and grade updated.");
  };

  const removeMember = async (member: ClassroomMember) => {
    if (!selectedClassroom) return;
    if (!window.confirm(`Remove ${member.learner.name} from "${selectedClassroom.name}"? Their account and learning data will remain.`)) return;
    setError("");
    setStatus("");
    setBusy(true);
    const result = await removeClassroomLearner(selectedClassroom.id, member.accountId);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDetails((current) => current
      ? {
          ...current,
          members: current.members.filter((item) => item.accountId !== member.accountId),
        }
      : current);
    setStatus("Learner removed from this classroom.");
  };

  return (
    <section className="settings-section" aria-labelledby="classrooms-title">
      <div className="settings-section-heading">
        <div>
          <p className="eyebrow">TEACHER ACCESS</p>
          <h2 id="classrooms-title">My classrooms</h2>
        </div>
      </div>
      <p className="soft-note">
        Add learner accounts by username to share their nickname, grade, lesson progress,
        quiz results, and estimated weekly minutes. You can edit nickname and grade only.
        Adding grants immediate access. Teacher roles are self-selected and are not verified;
        use synthetic accounts and learner data during testing.
      </p>
      {error ? <p className="learner-form-error" role="alert">{error}</p> : null}
      {status ? <p className="soft-note" role="status">{status}</p> : null}
      <form className="learner-form" onSubmit={create}>
        <label htmlFor="new-classroom-name">New classroom name</label>
        <Input
          id="new-classroom-name"
          value={className}
          maxLength={60}
          onChange={(event) => setClassName(event.target.value)}
          placeholder="For example: Class 4"
        />
        <Button type="submit" className="primary-action" disabled={busy}>
          Create classroom
        </Button>
      </form>
      {loading ? <p className="soft-note">Loading classrooms...</p> : null}
      {!loading && classrooms.length === 0 ? (
        <p className="soft-note">No classrooms yet. Create one to begin.</p>
      ) : null}
      {classrooms.length > 0 ? (
        <div className="segmented-options" role="group" aria-label="Choose classroom">
          {classrooms.map((classroom) => (
            <Button
              key={classroom.id}
              type="button"
              variant={classroom.id === selectedId ? "default" : "outline"}
              aria-pressed={classroom.id === selectedId}
              onClick={() => {
                setError("");
                setDetails(null);
                setSelectedId(classroom.id);
              }}
            >
              {classroom.name}
            </Button>
          ))}
          {selectedClassroom ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setDetails(null);
                setDetailRefresh((current) => current + 1);
              }}
            >
              Refresh roster
            </Button>
          ) : null}
        </div>
      ) : null}
      {selectedClassroom ? (
        <>
          <form className="learner-form" onSubmit={rename}>
            <label htmlFor="rename-classroom">Classroom name</label>
            <Input
              id="rename-classroom"
              value={renameValue}
              maxLength={60}
              onChange={(event) => setRenameValue(event.target.value)}
            />
            <Button type="submit" variant="outline" disabled={busy}>Rename classroom</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={removeClassroom}>
              Delete classroom
            </Button>
          </form>
          <form className="learner-form" onSubmit={addLearner}>
            <label htmlFor="add-learner-username">Add learner by account username</label>
            <Input
              id="add-learner-username"
              value={learnerUsername}
              maxLength={30}
              autoComplete="off"
              onChange={(event) => setLearnerUsername(event.target.value)}
            />
            <Button type="submit" variant="outline" disabled={busy}>
              Add learner
            </Button>
          </form>
          <h3>Classroom learners ({details?.members.length ?? 0})</h3>
          {details?.members.length ? (
            <ul className="completed-list">
              {details.members.map((member) => (
                <MemberEditor
                  key={member.accountId}
                  classroomId={selectedClassroom.id}
                  member={member}
                  onSaved={saveMember}
                  onRemove={() => void removeMember(member)}
                />
              ))}
            </ul>
          ) : details ? (
            <p className="soft-note">No learner accounts have been added to this classroom.</p>
          ) : (
            <p className="soft-note">Loading classroom members...</p>
          )}
        </>
      ) : null}
    </section>
  );
}
