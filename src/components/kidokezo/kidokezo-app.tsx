import { useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudRain,
  Divide,
  Droplets,
  Flame,
  GraduationCap,
  Headphones,
  Languages,
  Lightbulb,
  Pause,
  Play,
  Search,
  Settings,
  Sparkles,
  Sprout,
  Star,
  Sun,
  TimerOff,
  Trophy,
  Volume2,
  Waves,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TeacherSpace } from "@/components/kidokezo/teacher-space";
import { updateQuizResult, type QuizResult } from "@/components/kidokezo/learner-progress";
import {
  clearLocalLearnerData,
  DEFAULT_PREFERENCES,
  type Learner,
  type Preferences,
  type TextSize,
  type SpeechSpeed,
} from "@/components/kidokezo/learner-store";
import {
  lessonLibrary,
  practiceQuestions,
  type Lesson,
} from "@/components/kidokezo/kidokezo-content";
import {
  getCurrentUser,
  getSyncedLearner,
  loginAccount,
  logoutAccount,
  registerAccount,
  saveSyncedLearner,
  type BackendUser,
} from "@/lib/auth-client";

type SectionKey = "lessons" | "practice" | "progress" | "settings" | "teacher";
type ReadingMode = "read" | "listen" | "watch";

function mondayOf(date: Date): string {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7));
  return dateKey(copy);
}

function todayIndex(): number {
  return (new Date().getDay() + 6) % 7;
}

// Local calendar date (YYYY-MM-DD). toISOString() uses UTC, which gives the wrong day
// between midnight and 03:00 in Kenya (UTC+3) and so broke streaks and weekly totals.
function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function yesterdayKey(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return dateKey(date);
}

const EMPTY_WEEK = [0, 0, 0, 0, 0, 0, 0];

// Minutes for the current calendar week only. Stored data is only reset when the learner
// is next active, so a stale week must read as zeros until then.
function currentWeekMinutes(learner: Learner): number[] {
  return learner.weekStart === mondayOf(new Date()) ? learner.weeklyMinutes : EMPTY_WEEK;
}

// A streak is only alive if the learner was active today or yesterday.
function currentStreak(learner: Learner): number {
  if (!learner.lastActiveDate) return 0;
  return learner.lastActiveDate === dateKey(new Date()) || learner.lastActiveDate === yesterdayKey()
    ? learner.streak
    : 0;
}

function lessonPercent(lesson: Lesson, completed: boolean, furthestSection: number): number {
  if (completed) return 100;
  const total = Math.max(lesson.sections.length, 1);
  return Math.round((Math.min(furthestSection, total) / total) * 100);
}

function barHeight(minutes: number, weekMinutes: number[]): string {
  const scale = Math.max(15, ...weekMinutes);
  return `${Math.round((minutes / scale) * 100)}%`;
}

type NavigationItem = { key: SectionKey; label: string; english: string; icon: LucideIcon };

const navigation: NavigationItem[] = [
  { key: "lessons", label: "Masomo", english: "Lessons", icon: BookOpen },
  { key: "practice", label: "Mazoezi", english: "Practice", icon: CheckCircle2 },
  { key: "progress", label: "Maendeleo", english: "Progress", icon: Award },
  { key: "settings", label: "Mipangilio", english: "Settings", icon: Settings },
];
const teacherNavigation: NavigationItem = {
  key: "teacher",
  label: "Mwalimu",
  english: "Teacher space",
  icon: GraduationCap,
};

function navigationItems(canAccessTeacher: boolean): NavigationItem[] {
  return canAccessTeacher ? [...navigation, teacherNavigation] : navigation;
}

const lessonIcons: Record<Lesson["symbol"], LucideIcon> = {
  water: Droplets,
  fractions: Divide,
  plant: Sprout,
  story: BookOpen,
};

const choiceIcons: Record<string, LucideIcon> = {
  Evaporation: Sun,
  Condensation: Cloud,
  Precipitation: CloudRain,
};

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const subjectFilters = ["All", ...Array.from(new Set(lessonLibrary.map((lesson) => lesson.subject)))];

function BrandMark() {
  return (
    <div className="brand-lockup" aria-label="Kidokezo home">
      <span className="brand-symbol" aria-hidden="true">
        <BookOpenCheck />
      </span>
      <span className="brand-name">Kidokezo</span>
    </div>
  );
}

function NavigationButton({
  item,
  active,
  onSelect,
  mobile = false,
}: {
  item: NavigationItem;
  active: boolean;
  onSelect: () => void;
  mobile?: boolean;
}) {
  const Icon = item.icon;

  return (
    <Button
      type="button"
      variant="ghost"
      className={`nav-item${mobile ? " nav-item-mobile" : ""}`}
      aria-pressed={active}
      aria-current={active ? "page" : undefined}
      onClick={onSelect}
    >
      <Icon aria-hidden="true" />
      <span className="nav-item-label">
        <span>{item.label}</span>
        {!mobile && <span className="nav-item-english">{item.english}</span>}
      </span>
    </Button>
  );
}

function SideRail({
  activeSection,
  onNavigate,
  learner,
  onSignOut,
  canAccessTeacher,
}: {
  activeSection: SectionKey;
  onNavigate: (section: SectionKey) => void;
  learner: Learner;
  onSignOut: () => void;
  canAccessTeacher: boolean;
}) {
  return (
    <aside className="side-rail">
      <BrandMark />
      <p className="side-rail-label">LEARNING SPACE</p>
      <nav className="side-navigation" aria-label="Main navigation">
        {navigationItems(canAccessTeacher).map((item) => (
          <NavigationButton
            key={item.key}
            item={item}
            active={activeSection === item.key}
            onSelect={() => onNavigate(item.key)}
          />
        ))}
      </nav>
      <div className="side-rail-spacer" />
      <Button type="button" variant="ghost" className="learner-profile" onClick={onSignOut} aria-label={`Sign out ${learner.name}`}>
        <div className="learner-avatar" aria-hidden="true">
          {learner.name.trim().charAt(0).toLocaleUpperCase()}
        </div>
        <div className="learner-profile-copy">
          <strong>{learner.name}</strong>
          <span>Sign out</span>
        </div>
        <Sparkles className="profile-sparkle" aria-hidden="true" />
      </Button>
      <p className="side-rail-footnote">A little progress adds up.</p>
    </aside>
  );
}

function MobileNavigation({
  activeSection,
  onNavigate,
  canAccessTeacher,
}: {
  activeSection: SectionKey;
  onNavigate: (section: SectionKey) => void;
  canAccessTeacher: boolean;
}) {
  return (
    <nav
      className="mobile-navigation"
      aria-label="Main navigation"
      data-teacher-access={canAccessTeacher ? "true" : "false"}
    >
      {navigationItems(canAccessTeacher).map((item) => (
        <NavigationButton
          key={item.key}
          item={item}
          active={activeSection === item.key}
          onSelect={() => onNavigate(item.key)}
          mobile
        />
      ))}
    </nav>
  );
}

function PageHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {action ? <div className="heading-action">{action}</div> : null}
    </header>
  );
}

function CycleDiagram({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`cycle-diagram${compact ? " cycle-diagram-compact" : ""}`}
      role="img"
      aria-label="Water cycle: the Sun warms water, vapour rises, clouds form, and rain returns water to the ground."
    >
      <span className="cycle-label">THE JOURNEY OF A DROP</span>
      <div className="cycle-stages" aria-hidden="true">
        <div className="cycle-stage cycle-stage-sun">
          <span><Sun /></span>
          <small>Warmth</small>
        </div>
        <ArrowRight className="cycle-connector" />
        <div className="cycle-stage cycle-stage-vapour">
          <span><Waves /></span>
          <small>Vapour</small>
        </div>
        <ArrowRight className="cycle-connector" />
        <div className="cycle-stage cycle-stage-cloud">
          <span><Cloud /></span>
          <small>Clouds</small>
        </div>
        <ArrowRight className="cycle-connector" />
        <div className="cycle-stage cycle-stage-rain">
          <span><CloudRain /></span>
          <small>Rain</small>
        </div>
      </div>
    </div>
  );
}

// Illustration for a lesson. Only the water cycle has a dedicated diagram; every other
// lesson gets a simple icon panel instead of showing the wrong lesson's picture.
function LessonArtwork({ lesson, compact = false }: { lesson: Lesson; compact?: boolean }) {
  if (lesson.symbol === "water") return <CycleDiagram compact={compact} />;
  const Icon = lessonIcons[lesson.symbol];
  return (
    <div
      className={`cycle-diagram${compact ? " cycle-diagram-compact" : ""}`}
      role="img"
      aria-label={`${lesson.title}: a ${lesson.subject} lesson`}
    >
      <span className="cycle-label">{lesson.subject.toUpperCase()}</span>
      <div className="cycle-stages" aria-hidden="true">
        <div className="cycle-stage">
          <span><Icon /></span>
          <small>{lesson.title}</small>
        </div>
      </div>
    </div>
  );
}

function LessonCard({
  lesson,
  complete,
  percent,
  onOpen,
}: {
  lesson: Lesson;
  complete: boolean;
  percent: number;
  onOpen: () => void;
}) {
  const Icon = lessonIcons[lesson.symbol];
  const progress = percent;

  return (
    <article className={`lesson-card lesson-card-${lesson.accent}`}>
      <div className="lesson-card-topline">
        <span className={`lesson-symbol lesson-symbol-${lesson.accent}`} aria-hidden="true">
          <Icon />
        </span>
        {complete ? (
          <span className="completed-label"><Check aria-hidden="true" /> Done</span>
        ) : (
          <span className="lesson-duration">{lesson.duration} min</span>
        )}
      </div>
      <p className="lesson-meta">{lesson.subject} <span aria-hidden="true">·</span> {lesson.grade}</p>
      <h3>{lesson.title}</h3>
      <p className="lesson-card-subtitle">{lesson.subtitle}</p>
      <progress
        className="lesson-progress-meter"
        max={100}
        value={progress}
        aria-label={`${lesson.title}: ${progress}% complete`}
      />
      <div className="lesson-card-bottom">
        <span>{complete ? "Ready to revisit" : percent > 0 ? "In progress" : "Ready when you are"}</span>
        <Button type="button" variant="ghost" className="text-action" onClick={onOpen}>
          <span>{complete ? "Review" : percent > 0 ? "Continue" : "Open lesson"}</span>
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}

function LearningHome({
  learner,
  completedLessons,
  lessonProgress,
  searchText,
  onSearch,
  onOpenLesson,
  onViewProgress,
}: {
  learner: Learner;
  completedLessons: string[];
  lessonProgress: Record<string, number>;
  searchText: string;
  onSearch: (value: string) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onViewProgress: () => void;
}) {
  const [subject, setSubject] = useState("All");
  // The featured lesson is whichever one this learner should do next: one already started,
  // else the first unfinished one, else the first lesson (for revisiting).
  const featured =
    lessonLibrary.find((lesson) => !completedLessons.includes(lesson.id) && (lessonProgress[lesson.id] ?? 0) > 0) ??
    lessonLibrary.find((lesson) => !completedLessons.includes(lesson.id)) ??
    lessonLibrary[0];
  const weekMinutes = currentWeekMinutes(learner);
  const streak = currentStreak(learner);
  const filteredLessons = useMemo(() => {
    const query = searchText.trim().toLocaleLowerCase();
    return lessonLibrary.filter((lesson) => {
      const matchesSubject = subject === "All" || lesson.subject === subject;
      const matchesText =
        query.length === 0 ||
        `${lesson.title} ${lesson.subtitle} ${lesson.subject}`.toLocaleLowerCase().includes(query);
      return matchesSubject && matchesText;
    });
  }, [searchText, subject]);

  if (!featured) return null;

  const featuredComplete = completedLessons.includes(featured.id);
  const featuredProgress = lessonPercent(featured, featuredComplete, lessonProgress[featured.id] ?? 0);
  const totalMinutes = weekMinutes.reduce((sum, minutes) => sum + minutes, 0);
  const featuredKicker = featuredComplete
    ? "REVISIT A FAVOURITE"
    : featuredProgress > 0
      ? "PICK UP WHERE YOU LEFT OFF"
      : "START HERE";

  return (
    <>
      <PageHeading
        eyebrow="LEARNING SPACE"
        title={`Good to see you, ${learner.name}.`}
        subtitle="Choose a small step. You can learn at your own pace."
        action={
          <span className="streak-badge">
            <Flame aria-hidden="true" />
            <span>{streak}-day streak</span>
          </span>
        }
      />

      <section className="resume-card" aria-labelledby="resume-title">
        <div className="resume-copy">
          <span className="section-kicker">{featuredKicker}</span>
          <p className="lesson-meta">{featured.subject.toUpperCase()} <span aria-hidden="true">·</span> {featured.grade.toUpperCase()}</p>
          <h2 id="resume-title">{featured.title}</h2>
          <p className="resume-description">{featured.subtitle}</p>
          <div className="resume-progress-label">
            <span>{featuredComplete ? "Lesson complete" : featuredProgress > 0 ? "In progress" : "Ready to begin"}</span>
            <span>{featuredProgress}%</span>
          </div>
          <progress
            className="resume-progress-meter"
            max={100}
            value={featuredProgress}
            aria-label={`${featured.title}: ${featuredProgress}% complete`}
          />
          <Button type="button" className="primary-action" onClick={() => onOpenLesson(featured)}>
            {featuredComplete ? "Review lesson" : featuredProgress > 0 ? "Continue lesson" : "Start lesson"}
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
        <LessonArtwork lesson={featured} compact />
      </section>

      <div className="home-grid">
        <aside className="weekly-panel" aria-labelledby="week-title">
          <div className="weekly-panel-heading">
            <div>
              <p className="eyebrow">YOUR RHYTHM</p>
              <h2 id="week-title">This week</h2>
            </div>
            <span className="weekly-icon" aria-hidden="true"><Sparkles /></span>
          </div>
          <p className="weekly-summary"><strong>{completedLessons.length}</strong> lesson{completedLessons.length === 1 ? "" : "s"} finished so far</p>
          <div className="week-bars" role="img" aria-label={`Estimated minutes spent learning this week: ${weekMinutes.join(", ")} from Monday to Sunday`}>
            {weekMinutes.map((minutes, index) => (
              <div className="week-column" key={`${dayLabels[index] ?? "day"}-${index}`}>
                <span className="week-bar-track">
                  <span className="week-bar-fill" style={{ height: barHeight(minutes, weekMinutes) }} />
                </span>
                <span className="week-day">{dayLabels[index]}</span>
                <span className="week-minute">{minutes}</span>
              </div>
            ))}
          </div>
          <div className="weekly-goal">
            <div className="weekly-goal-label">
              <span>Lesson goal</span>
              <strong>{completedLessons.length} of {lessonLibrary.length} lessons</strong>
            </div>
            <progress
              className="weekly-goal-meter"
              max={lessonLibrary.length}
              value={Math.min(completedLessons.length, lessonLibrary.length)}
              aria-label={`${completedLessons.length} of ${lessonLibrary.length} lessons finished`}
            />
          </div>
          <div className="weekly-note">
            <Lightbulb aria-hidden="true" />
            <span>About {totalMinutes} minutes of learning this week, one step at a time.</span>
          </div>
          <Button type="button" variant="outline" className="progress-link" onClick={onViewProgress}>
            See your progress <ArrowRight aria-hidden="true" />
          </Button>
        </aside>

        <section className="lesson-library" aria-labelledby="library-title">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">FIND YOUR NEXT TOPIC</p>
              <h2 id="library-title">Explore lessons</h2>
            </div>
            <span className="lesson-count">{filteredLessons.length} lessons</span>
          </div>

          <form className="lesson-search" role="search" onSubmit={(event) => event.preventDefault()}>
            <Search aria-hidden="true" />
            <Input
              type="search"
              aria-label="Search lessons"
              placeholder="Search topics"
              value={searchText}
              onChange={(event) => onSearch(event.target.value)}
            />
          </form>

          <div className="subject-filters" aria-label="Filter by subject">
            {subjectFilters.map((filter) => (
              <Button
                key={filter}
                type="button"
                variant={subject === filter ? "default" : "outline"}
                className="filter-button"
                aria-pressed={subject === filter}
                onClick={() => setSubject(filter)}
              >
                {filter}
              </Button>
            ))}
          </div>

          {filteredLessons.length > 0 ? (
            <div className="lesson-grid">
              {filteredLessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  complete={completedLessons.includes(lesson.id)}
                  percent={lessonPercent(lesson, completedLessons.includes(lesson.id), lessonProgress[lesson.id] ?? 0)}
                  onOpen={() => onOpenLesson(lesson)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-lessons">
              <Search aria-hidden="true" />
              <p>No lessons match that search.</p>
              <Button type="button" variant="outline" onClick={() => onSearch("")}>Clear search</Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function LessonStudy({
  lesson,
  preferences,
  startSection,
  onSectionReached,
  onBack,
  onComplete,
  onPractice,
  onSettings,
}: {
  lesson: Lesson;
  preferences: Preferences;
  startSection: number;
  onSectionReached: (lessonId: string, sectionIndex: number) => void;
  onBack: () => void;
  onComplete: (lessonId: string) => void;
  onPractice: (lessonId: string) => void;
  onSettings: () => void;
}) {
  const [mode, setMode] = useState<ReadingMode>("read");
  const [sectionIndex, setSectionIndex] = useState(() =>
    Math.max(0, Math.min(startSection, lesson.sections.length - 1)),
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [highlightedParagraph, setHighlightedParagraph] = useState(-1);
  const [speechNotice, setSpeechNotice] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const currentSection = lesson.sections[sectionIndex];

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    setIsSpeaking(false);
    setHighlightedParagraph(-1);
    setSpeechNotice("");
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [mode, sectionIndex]);

  // Remember how far the learner got, so lesson cards and the featured card show real progress.
  useEffect(() => {
    onSectionReached(lesson.id, sectionIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id, sectionIndex]);

  if (!currentSection) return null;

  const readingParagraphs = preferences.plainLanguage
    ? [currentSection.keyIdea]
    : currentSection.paragraphs;
  const progress = Math.round(((sectionIndex + 1) / Math.max(lesson.sections.length, 1)) * 100);

  const toggleSpeech = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechNotice("Read-aloud is not available in this browser. You can still read along below.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setHighlightedParagraph(-1);
      setSpeechNotice("Audio stopped.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(readingParagraphs.join(" "));
    const ranges: { start: number; end: number }[] = [];
    let offset = 0;
    readingParagraphs.forEach((paragraph) => {
      ranges.push({ start: offset, end: offset + paragraph.length });
      offset += paragraph.length + 1;
    });
    // Use a Kiswahili voice for Kiswahili lessons, and say so honestly if the device has none.
    const wantedLang = lesson.subject === "Kiswahili" ? "sw-KE" : "en-KE";
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice =
      voices.find((voice) => voice.lang.toLowerCase().replace("_", "-") === wantedLang.toLowerCase()) ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith(wantedLang.slice(0, 2)));
    if (wantedLang === "sw-KE" && voices.length > 0 && !matchingVoice) {
      setSpeechNotice("No Kiswahili voice is installed on this device. You can still read the lesson below.");
      return;
    }
    utterance.lang = wantedLang;
    if (matchingVoice) utterance.voice = matchingVoice;
    utterance.rate = preferences.speechSpeed === "slow" ? 0.8 : preferences.speechSpeed === "quick" ? 1.15 : 1;
    utterance.onstart = () => {
      setIsSpeaking(true);
      setSpeechNotice("Reading aloud.");
    };
    utterance.onboundary = (event) => {
      const paragraphIndex = ranges.findIndex(
        (range) => event.charIndex >= range.start && event.charIndex <= range.end,
      );
      if (paragraphIndex >= 0) setHighlightedParagraph(paragraphIndex);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setHighlightedParagraph(-1);
      setSpeechNotice("Audio finished.");
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeechNotice("Audio playback stopped. You can continue reading below.");
    };
    window.speechSynthesis.speak(utterance);
  };

  const goToNextSection = () => {
    if (sectionIndex < lesson.sections.length - 1) {
      setSectionIndex((current) => current + 1);
      return;
    }
    setIsComplete(true);
    onComplete(lesson.id);
  };

  if (isComplete) {
    return (
      <section className="lesson-complete" aria-labelledby="complete-title">
        <span className="complete-emblem" aria-hidden="true"><CheckCircle2 /></span>
        <p className="eyebrow">A GOOD STEP FORWARD</p>
        <h1 id="complete-title">Lesson complete</h1>
        <p>You finished <strong>{lesson.title}</strong>. Take a moment to feel proud of that.</p>
        <div className="complete-actions">
          <Button type="button" className="primary-action" onClick={() => onPractice(lesson.id)}>
            Try a practice question <ArrowRight aria-hidden="true" />
          </Button>
          <Button type="button" variant="outline" onClick={onBack}>Back to lessons</Button>
        </div>
      </section>
    );
  }

  return (
    <div className="lesson-study">
      <Button type="button" variant="ghost" className="back-action" onClick={onBack}>
        <ArrowLeft aria-hidden="true" /> Back to lessons
      </Button>

      <header className="lesson-study-heading">
        <div>
          <p className="lesson-meta">{lesson.subject.toUpperCase()} <span aria-hidden="true">·</span> {lesson.grade.toUpperCase()}</p>
          <h1>{lesson.title}</h1>
          <p className="page-subtitle">{lesson.subtitle}</p>
        </div>
        <span className="time-badge"><TimerOff aria-hidden="true" /> No time limit</span>
      </header>

      <div className="study-progress-row">
        <span>Section {sectionIndex + 1} of {lesson.sections.length}</span>
        <progress className="study-progress-meter" max={100} value={progress} aria-label={`Lesson progress ${progress}%`} />
        <span>{progress}%</span>
      </div>

      <div className="mode-switcher" role="group" aria-label="Choose how to learn">
        {([
          { key: "read", label: "Read", icon: BookOpen },
          { key: "listen", label: "Listen", icon: Headphones },
          { key: "watch", label: "Watch", icon: Play },
        ] as const).map((option) => {
          const Icon = option.icon;
          return (
            <Button
              key={option.key}
              type="button"
              variant={mode === option.key ? "default" : "ghost"}
              className="mode-button"
              aria-pressed={mode === option.key}
              onClick={() => setMode(option.key)}
            >
              <Icon aria-hidden="true" /> {option.label}
            </Button>
          );
        })}
      </div>

      <section className="reader-surface" aria-labelledby="section-title">
        {mode === "watch" ? (
          <div className="watch-mode-content">
            <div className="watch-heading">
              <div>
                <p className="eyebrow">VISUAL WALKTHROUGH · PREVIEW</p>
                <h2 id="section-title">{currentSection.title}</h2>
              </div>
              <span className="caption-indicator">{preferences.captions ? "Captions on" : "Captions off"}</span>
            </div>
            <LessonArtwork lesson={lesson} />
            {preferences.captions ? (
              <div className="caption-panel" aria-label="Lesson caption">
                <span className="caption-label">CAPTION</span>
                <p>{currentSection.caption}</p>
              </div>
            ) : (
              <div className="caption-off-note">
                Captions are off. <Button type="button" variant="link" onClick={onSettings}>Turn them on in settings</Button>
              </div>
            )}
            <div className="ksl-preview">
              <span className="ksl-icon" aria-hidden="true"><Languages /></span>
              <div>
                <h3>Kenyan Sign Language · not yet available</h3>
                <p>Read the visual and captions for this prototype. Real sign-language clips will be added after review with KSL users.</p>
              </div>
              <span className="preview-tag">Preview</span>
            </div>
          </div>
        ) : (
          <>
            <div className="reader-heading-row">
              <div>
                <p className="eyebrow">{mode === "listen" ? "LISTEN AND FOLLOW ALONG" : "TAKE YOUR TIME"}</p>
                <h2 id="section-title">{currentSection.title}</h2>
              </div>
              {mode === "listen" && preferences.readAloud ? (
                <Button type="button" variant="outline" className="audio-action" onClick={toggleSpeech}>
                  {isSpeaking ? <Pause aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                  {isSpeaking ? "Stop audio" : "Read aloud"}
                </Button>
              ) : null}
            </div>
            {mode === "listen" && !preferences.readAloud ? (
              <p className="soft-note">Read-aloud controls are turned off in settings.</p>
            ) : null}
            <div className="reader-copy">
              {readingParagraphs.map((paragraph, index) => (
                <p
                  className={isSpeaking && highlightedParagraph === index ? "reader-line-spoken" : ""}
                  key={`${sectionIndex}-${index}`}
                >
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="key-idea">
              <span className="key-idea-icon" aria-hidden="true"><Lightbulb /></span>
              <div>
                <span className="key-idea-label">KEY IDEA</span>
                <p>{currentSection.keyIdea}</p>
              </div>
            </div>
            <p className="speech-status" aria-live="polite">{speechNotice}</p>
          </>
        )}
      </section>

      <div className="lesson-step-controls">
        <Button
          type="button"
          variant="outline"
          className="step-button"
          disabled={sectionIndex === 0}
          onClick={() => setSectionIndex((current) => Math.max(current - 1, 0))}
        >
          <ChevronLeft aria-hidden="true" /> Previous
        </Button>
        <Button type="button" className="primary-action" onClick={goToNextSection}>
          {sectionIndex === lesson.sections.length - 1 ? "Finish lesson" : "Next section"}
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

function PracticeView({
  lesson,
  onComplete,
  hapticFeedback,
  quizResult,
}: {
  lesson: Lesson | null;
  onComplete: (lessonId: string, score: number, total: number) => void;
  hapticFeedback: boolean;
  quizResult: QuizResult | undefined;
}) {
  const [format, setFormat] = useState<"words" | "pictures">("words");
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [firstTryScore, setFirstTryScore] = useState(0);
  const [firstAttemptRecorded, setFirstAttemptRecorded] = useState(false);
  const [quizSaved, setQuizSaved] = useState(false);

  if (!lesson) {
    return (
      <div className="practice-page">
        <PageHeading
          eyebrow="PRACTICE"
          title="Choose a finished lesson."
          subtitle="Practice questions open after you complete a lesson."
        />
      </div>
    );
  }

  const questions = practiceQuestions[lesson.id] ?? [];
  const practiceQuestion = questions[questionIndex];
  if (!practiceQuestion) return null;

  // The Pictures style only makes sense when this question's choices have pictures.
  const hasPictures = practiceQuestion.choices.some((choice) => choiceIcons[choice]);
  const activeFormat = hasPictures ? format : "words";

  const checkAnswer = () => {
    if (!selectedAnswer || isCorrect === true || quizSaved) return;
    const correct = selectedAnswer === practiceQuestion.answer;
    let score = firstTryScore;
    if (!firstAttemptRecorded) {
      if (correct) score++;
      setFirstTryScore(score);
      setFirstAttemptRecorded(true);
    }
    setIsCorrect(correct);
    if (correct && questionIndex === questions.length - 1) {
      setQuizSaved(true);
      onComplete(lesson.id, score, questions.length);
    }
    if (hapticFeedback && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(correct ? 30 : 70);
    }
  };

  const resetSelection = () => {
    setSelectedAnswer("");
    setIsCorrect(null);
  };

  const nextQuestion = () => {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((current) => current + 1);
      resetSelection();
      setFirstAttemptRecorded(false);
    }
  };

  const restartQuiz = () => {
    setQuestionIndex(0);
    setFirstTryScore(0);
    setFirstAttemptRecorded(false);
    setQuizSaved(false);
    resetSelection();
  };

  return (
    <div className="practice-page">
      <PageHeading
        eyebrow="PRACTICE"
        title={lesson.title}
        subtitle="Practice what you learned in this lesson. No timer; the score counts your first answer to each question."
        action={<span className="time-badge"><TimerOff aria-hidden="true" /> Untimed</span>}
      />
      <section className="practice-question" aria-labelledby="practice-prompt">
        <div className="question-topline">
          <span className="question-number">
            QUESTION {String(questionIndex + 1).padStart(2, "0")} OF {String(questions.length).padStart(2, "0")}
          </span>
          <span className="question-subject">{lesson.subject.toUpperCase()} <span aria-hidden="true">·</span> {lesson.title.toUpperCase()}</span>
        </div>
        <h2 id="practice-prompt">{practiceQuestion.prompt}</h2>
        {hasPictures ? (
        <div className="answer-format-row">
          <span>Choose your answer style</span>
          <div className="answer-format-switch" role="group" aria-label="Answer format">
            <Button
              type="button"
              variant={format === "words" ? "default" : "ghost"}
              aria-pressed={format === "words"}
              onClick={() => { setFormat("words"); resetSelection(); }}
            >
              Words
            </Button>
            <Button
              type="button"
              variant={format === "pictures" ? "default" : "ghost"}
              aria-pressed={format === "pictures"}
              onClick={() => { setFormat("pictures"); resetSelection(); }}
            >
              Pictures
            </Button>
          </div>
        </div>
        ) : null}
        <div className={`answer-options${activeFormat === "pictures" ? " answer-options-pictures" : ""}`} role="group" aria-label="Answer choices">
          {practiceQuestion.choices.map((choice, index) => {
            const ChoiceIcon = choiceIcons[choice];
            return (
              <Button
                key={choice}
                type="button"
                variant="outline"
                className="answer-option"
                aria-pressed={selectedAnswer === choice}
                disabled={isCorrect === true || quizSaved}
                onClick={() => { setSelectedAnswer(choice); setIsCorrect(null); }}
              >
                <span className="answer-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
                {activeFormat === "pictures" && ChoiceIcon ? <ChoiceIcon className="answer-picture" aria-hidden="true" /> : null}
                <span>{choice}</span>
                {selectedAnswer === choice ? <Check className="answer-check" aria-hidden="true" /> : null}
              </Button>
            );
          })}
        </div>
        {isCorrect === true ? (
          <div className="answer-feedback answer-feedback-correct" role="status">
            <CheckCircle2 aria-hidden="true" />
            <div><strong>That’s right.</strong><p>{practiceQuestion.explanation}</p></div>
          </div>
        ) : null}
        {isCorrect === false ? (
          <div className="answer-feedback answer-feedback-try-again" role="status">
            <Lightbulb aria-hidden="true" />
            <div><strong>Not quite yet.</strong><p>Look at the lesson again, then choose another answer.</p></div>
          </div>
        ) : null}
        <div className="question-actions">
          {quizSaved ? (
            <>
              <div className="practice-complete" role="status">
                <Check aria-hidden="true" />
                <div>
                  <strong>Practice complete.</strong>
                  <p>This attempt: {firstTryScore} of {questions.length} on your first try.</p>
                  {quizResult ? (
                    <p>
                      Saved: latest {quizResult.latestScore}/{quizResult.total} ·
                      best {quizResult.bestScore}/{quizResult.total} ·
                      {" "}{quizResult.attempts} {quizResult.attempts === 1 ? "attempt" : "attempts"}
                    </p>
                  ) : null}
                </div>
              </div>
              <Button type="button" variant="outline" onClick={restartQuiz}>Try again</Button>
            </>
          ) : isCorrect === true && questionIndex < questions.length - 1 ? (
            <Button type="button" className="primary-action" onClick={nextQuestion}>
              Next question <ArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" className="primary-action" disabled={!selectedAnswer || isCorrect === true} onClick={checkAnswer}>
              Check answer <ArrowRight aria-hidden="true" />
            </Button>
          )}
          {isCorrect === true && !quizSaved ? (
            <span className="practice-complete">
              <Check aria-hidden="true" />
              {" "}Answer saved
            </span>
          ) : null}
        </div>
      </section>
      <p className="practice-encouragement"><Sparkles aria-hidden="true" /> Every answer is a chance to learn.</p>
    </div>
  );
}

function ProgressView({ completedLessons, learner }: { completedLessons: string[]; learner: Learner }) {
  const weekMinutes = currentWeekMinutes(learner);
  const streak = currentStreak(learner);
  const totalMinutes = weekMinutes.reduce((sum, minutes) => sum + minutes, 0);
  const completedNames = lessonLibrary.filter((lesson) => completedLessons.includes(lesson.id));

  return (
    <div className="progress-page">
      <PageHeading
        eyebrow="YOUR LEARNING JOURNEY"
        title="Look how far you’ve come."
        subtitle="Small steps count. Your progress belongs to you."
      />
      <div className="stats-row" aria-label="Learning totals">
        <div className="stat-item">
          <span className="stat-icon stat-icon-sun" aria-hidden="true"><BookOpenCheck /></span>
          <strong>{completedLessons.length}</strong>
          <span>lessons finished</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon stat-icon-sky" aria-hidden="true"><Headphones /></span>
          <strong>{totalMinutes}</strong>
          <span>estimated minutes this week</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon stat-icon-coral" aria-hidden="true"><Flame /></span>
          <strong>{streak} {streak === 1 ? "day" : "days"}</strong>
          <span>learning streak</span>
        </div>
      </div>

      <section className="progress-section" aria-labelledby="activity-title">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">YOUR RECENT RHYTHM</p>
            <h2 id="activity-title">Learning time</h2>
          </div>
          <span className="lesson-count">Minutes each day</span>
        </div>
        <div className="activity-chart" role="img" aria-label={`Estimated daily learning minutes, Monday to Sunday: ${weekMinutes.join(", ")}`}>
          {weekMinutes.map((minutes, index) => (
            <div className="activity-day" key={`${dayLabels[index] ?? "day"}-${index}`}>
              <span className="activity-minutes">{minutes} min</span>
              <span className="activity-track">
                <span className="activity-fill" style={{ height: barHeight(minutes, weekMinutes) }} />
              </span>
              <span className="activity-label">{dayLabels[index]}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="progress-section completed-section" aria-labelledby="completed-title">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">A MOMENT TO CELEBRATE</p>
            <h2 id="completed-title">Finished lessons</h2>
          </div>
          <span className="completed-count"><Trophy aria-hidden="true" /> {completedNames.length}</span>
        </div>
        {completedNames.length > 0 ? (
          <ul className="completed-list">
            {completedNames.map((lesson) => {
              const result = learner.quizResults?.[lesson.id];
              const Icon = lessonIcons[lesson.symbol];
              return (
                <li key={lesson.id}>
                  <span className={`lesson-symbol lesson-symbol-${lesson.accent}`} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="completed-copy">
                    <strong>{lesson.title}</strong>
                    <span>{lesson.subject} · {lesson.grade}</span>
                    {result ? (
                      <span>
                        Practice: latest {result.latestScore}/{result.total}, best {result.bestScore}/{result.total}
                        {" · "}{result.attempts} {result.attempts === 1 ? "try" : "tries"}
                      </span>
                    ) : (
                      <span>Practice not completed</span>
                    )}
                  </span>
                  <CheckCircle2 className="completed-check" aria-label="Completed" />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="soft-note">Your finished lessons will appear here. Start with one small step.</p>
        )}
      </section>
    </div>
  );
}

function PreferenceToggle({
  id,
  title,
  description,
  checked,
  onCheckedChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="preference-row">
      <div className="preference-copy">
        <h3 id={`${id}-label`}>{title}</h3>
        <p id={`${id}-description`}>{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
      />
    </div>
  );
}

function SettingsView({
  preferences,
  onChange,
  backendUser,
  syncStatus,
  onLogout,
}: {
  preferences: Preferences;
  onChange: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  backendUser: BackendUser;
  syncStatus: string;
  onLogout: () => void;
}) {
  const sizes: { value: TextSize; label: string }[] = [
    { value: "standard", label: "Standard" },
    { value: "large", label: "Large" },
    { value: "larger", label: "Largest" },
  ];
  const speeds: { value: SpeechSpeed; label: string }[] = [
    { value: "slow", label: "Slow" },
    { value: "steady", label: "Steady" },
    { value: "quick", label: "Quick" },
  ];

  return (
    <div className="settings-page">
      <PageHeading
        eyebrow="MAKE IT YOURS"
        title="Your way to learn."
        subtitle="Choose the reading and feedback that feel right for you."
      />
      <section className="settings-section" aria-labelledby="reading-settings-title">
        <div className="settings-section-heading">
          <span className="settings-section-icon" aria-hidden="true"><BookOpen /></span>
          <div><p className="eyebrow">READING & LISTENING</p><h2 id="reading-settings-title">How content feels</h2></div>
        </div>
        <PreferenceToggle
          id="large-text"
          title="Roomier line spacing"
          description="Add space between lines to make reading feel easier."
          checked={preferences.wideSpacing}
          onCheckedChange={(checked) => onChange("wideSpacing", checked)}
        />
        <PreferenceToggle
          id="plain-language"
          title="Plain-language mode"
          description="Show one short key idea at a time."
          checked={preferences.plainLanguage}
          onCheckedChange={(checked) => onChange("plainLanguage", checked)}
        />
        <PreferenceToggle
          id="read-aloud"
          title="Read-aloud controls"
          description="Show a play button for lesson text."
          checked={preferences.readAloud}
          onCheckedChange={(checked) => onChange("readAloud", checked)}
        />
        <div className="preference-row preference-choice-row">
          <div className="preference-copy"><h3 id="text-size-title">Text size</h3><p>Pick a comfortable size for lesson text.</p></div>
          <div className="segmented-options" role="group" aria-labelledby="text-size-title">
            {sizes.map((size) => (
              <Button
                key={size.value}
                type="button"
                variant={preferences.textSize === size.value ? "default" : "outline"}
                aria-pressed={preferences.textSize === size.value}
                onClick={() => onChange("textSize", size.value)}
              >
                {size.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="preference-row preference-choice-row">
          <div className="preference-copy"><h3 id="speech-speed-title">Speaking speed</h3><p>Change how quickly lesson text is read aloud.</p></div>
          <div className="segmented-options" role="group" aria-labelledby="speech-speed-title">
            {speeds.map((speed) => (
              <Button
                key={speed.value}
                type="button"
                variant={preferences.speechSpeed === speed.value ? "default" : "outline"}
                aria-pressed={preferences.speechSpeed === speed.value}
                onClick={() => onChange("speechSpeed", speed.value)}
              >
                {speed.label}
              </Button>
            ))}
          </div>
        </div>
      </section>

      <section className="settings-section" aria-labelledby="display-settings-title">
        <div className="settings-section-heading">
          <span className="settings-section-icon settings-section-icon-sun" aria-hidden="true"><Sun /></span>
          <div><p className="eyebrow">DISPLAY & FEEDBACK</p><h2 id="display-settings-title">What helps you focus</h2></div>
        </div>
        <PreferenceToggle
          id="high-contrast"
          title="High contrast"
          description="Use stronger contrast between words and the page."
          checked={preferences.highContrast}
          onCheckedChange={(checked) => onChange("highContrast", checked)}
        />
        <PreferenceToggle
          id="captions"
          title="Show captions"
          description="Keep lesson captions visible in watch mode."
          checked={preferences.captions}
          onCheckedChange={(checked) => onChange("captions", checked)}
        />
        <PreferenceToggle
          id="haptic-feedback"
          title="Gentle vibration alerts"
          description="Use a short vibration for quiz feedback when your device supports it."
          checked={preferences.hapticFeedback}
          onCheckedChange={(checked) => onChange("hapticFeedback", checked)}
        />
      </section>
      <section className="settings-section" aria-labelledby="facilitator-guide-title">
        <div className="settings-section-heading">
          <span className="settings-section-icon" aria-hidden="true"><Lightbulb /></span>
          <div>
            <p className="eyebrow">SUPERVISED TESTING</p>
            <h2 id="facilitator-guide-title">Facilitator quick start</h2>
          </div>
        </div>
        <ol className="soft-list">
          <li>Create a learner account or sign in with the test account.</li>
          <li>Open a lesson and try Read, Listen, and Watch.</li>
          <li>Complete the lesson and answer the practice questions.</li>
          <li>Change text size or contrast; preferences are saved to the learner account.</li>
          <li>Open Teacher Space and create, edit, export, and remove a test plan.</li>
          <li>Sign out when the session is finished.</li>
        </ol>
      </section>
      <section className="settings-section" aria-labelledby="account-title">
        <div className="settings-section-heading">
          <span className="settings-section-icon" aria-hidden="true"><Settings /></span>
          <div>
            <p className="eyebrow">ACCOUNT & PRIVACY</p>
            <h2 id="account-title">Signed in account</h2>
          </div>
        </div>
        <p className="soft-note">
          Signed in as <strong>{backendUser.username}</strong> ({backendUser.role}).
          Learner profiles, progress, quiz results, and preferences are stored with your account
          and are not saved in this browser.
        </p>
        {syncStatus ? <p className="soft-note" role="status">{syncStatus}</p> : null}
        <Button type="button" variant="outline" onClick={onLogout}>Sign out</Button>
      </section>
      <p className="settings-footnote"><Star aria-hidden="true" /> Your choices are saved to your learner account.</p>
    </div>
  );
}

function LearnerGate({
  backendUser,
  accountChecked,
  syncReady,
  syncStatus,
  profileError,
  profileExists,
  cleanupError,
  onRetryProfile,
  onCreateProfile,
  onLogin,
  onRegister,
  onLogout,
}: {
  backendUser: BackendUser | null;
  accountChecked: boolean;
  syncReady: boolean;
  syncStatus: string;
  profileError: string;
  profileExists: boolean;
  cleanupError: string;
  onRetryProfile: () => void;
  onCreateProfile: (name: string, grade: string) => Promise<void>;
  onLogin: (username: string, password: string) => Promise<string | null>;
  onRegister: (username: string, email: string, password: string, role: "teacher" | "learner") => Promise<string | null>;
  onLogout: () => void;
}) {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("Class 5");
  const [accountUsername, setAccountUsername] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountError, setAccountError] = useState("");
  const [accountSubmitting, setAccountSubmitting] = useState(false);
  const [accountMode, setAccountMode] = useState<"signin" | "register">("signin");
  const [accountRole, setAccountRole] = useState<"teacher" | "learner">("learner");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFormError, setProfileFormError] = useState("");

  return (
    <div className="learner-gate">
      <div className="learner-gate-card learner-gate-card-wide">
        <div className="learner-gate-brand"><BrandMark /></div>
        <div className="learner-gate-intro">
          <p className="eyebrow">WELCOME TO KIDOKEZO</p>
          <h1>Learning starts with you.</h1>
          <p>Sign in or create an account to access lessons. Your learner profile and progress stay with your account, not this browser.</p>
          {!backendUser ? (
            <a
              className="learner-account-shortcut"
              href="#setup-account-username"
              onClick={() => setAccountMode("signin")}
            >
              Already have an account? Sign in <ArrowRight aria-hidden="true" />
            </a>
          ) : null}
        </div>
        {cleanupError ? (
          <>
            <p className="learner-form-error" role="alert">{cleanupError}</p>
            <Button type="button" variant="outline" onClick={() => window.location.reload()}>
              Retry learner-data cleanup
            </Button>
          </>
        ) : null}
        <div className="learner-gate-options">
          <section className="learner-gate-option" aria-labelledby="existing-account-title">
            <p className="eyebrow">ACCOUNT ACCESS</p>
            <h2 id="existing-account-title">{backendUser ? "Learner profile" : "Sign in or create an account"}</h2>
            <p className="soft-note">Learners and teachers have separate account access.</p>
            {!accountChecked ? (
              <p className="soft-note" role="status">Checking your account...</p>
            ) : cleanupError ? (
              <p className="soft-note">Learning is locked until old learner data can be removed from this browser.</p>
            ) : null}
            {cleanupError ? null : !accountChecked ? null : backendUser ? (
              <>
                <p className="soft-note">Signed in as {backendUser.username} ({backendUser.role}).</p>
                {backendUser.role === "learner" ? (
                  !syncReady ? (
                    <p className="soft-note" role="status">{syncStatus || "Loading your learner profile..."}</p>
                  ) : profileError ? (
                    <>
                      <p className="learner-form-error" role="alert">{profileError}</p>
                      <Button type="button" variant="outline" onClick={onRetryProfile}>Retry profile loading</Button>
                    </>
                  ) : profileExists ? (
                    <p className="soft-note" role="status">{syncStatus || "Opening your learning space..."}</p>
                  ) : (
                    <form
                      className="learner-form"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const cleanName = name.trim();
                        if (cleanName.length < 2) {
                          setProfileFormError("Use at least 2 characters for the learner name.");
                          return;
                        }
                        setProfileSaving(true);
                        setProfileFormError("");
                        try {
                          await onCreateProfile(cleanName, grade);
                        } catch (error) {
                          setProfileFormError(error instanceof Error ? error.message : "The learner profile could not be saved.");
                        } finally {
                          setProfileSaving(false);
                        }
                      }}
                    >
                      <p className="soft-note">Create your learner profile. It will be saved to your account before lessons open.</p>
                      <label htmlFor="learner-name">Learner name or nickname</label>
                      <Input
                        id="learner-name"
                        value={name}
                        maxLength={40}
                        autoComplete="name"
                        onChange={(event) => {
                          setName(event.target.value);
                          setProfileFormError("");
                        }}
                      />
                      <label htmlFor="learner-grade">Class or grade</label>
                      <select id="learner-grade" value={grade} onChange={(event) => setGrade(event.target.value)} className="learner-grade-select">
                        {["Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Other"].map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                      {profileFormError ? <p className="learner-form-error" role="alert">{profileFormError}</p> : null}
                      <Button type="submit" className="primary-action" disabled={profileSaving}>
                        {profileSaving ? "Saving profile..." : "Save profile and continue"} <ArrowRight aria-hidden="true" />
                      </Button>
                    </form>
                  )
                ) : null}
                <Button type="button" variant="outline" onClick={onLogout}>Sign out</Button>
              </>
            ) : (
              <form
                className="learner-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (accountSubmitting) return;
                  setAccountError("");
                  setAccountSubmitting(true);
                  try {
                    const message = accountMode === "register"
                      ? await onRegister(accountUsername, accountEmail, accountPassword, accountRole)
                      : await onLogin(accountUsername, accountPassword);
                    if (message) setAccountError(message);
                  } catch (error) {
                    setAccountError(error instanceof Error ? error.message : "Account access could not be completed.");
                  } finally {
                    setAccountSubmitting(false);
                  }
                }}
              >
                <div className="segmented-options" role="group" aria-label="Account action">
                  <Button
                    type="button"
                    variant={accountMode === "signin" ? "default" : "outline"}
                    aria-pressed={accountMode === "signin"}
                    disabled={accountSubmitting}
                    onClick={() => setAccountMode("signin")}
                  >
                    Sign in
                  </Button>
                  <Button
                    type="button"
                    variant={accountMode === "register" ? "default" : "outline"}
                    aria-pressed={accountMode === "register"}
                    disabled={accountSubmitting}
                    onClick={() => setAccountMode("register")}
                  >
                    Create account
                  </Button>
                </div>
                <label htmlFor="setup-account-username">Username</label>
                <Input
                  id="setup-account-username"
                  value={accountUsername}
                  maxLength={30}
                  required
                  minLength={3}
                  autoComplete="username"
                  disabled={accountSubmitting}
                  onChange={(event) => setAccountUsername(event.target.value)}
                />
                {accountMode === "register" ? (
                  <>
                    <label htmlFor="setup-account-email">Email</label>
                    <Input
                      id="setup-account-email"
                      type="email"
                      value={accountEmail}
                      maxLength={254}
                      required
                      autoComplete="email"
                      disabled={accountSubmitting}
                      onChange={(event) => setAccountEmail(event.target.value)}
                    />
                  </>
                ) : null}
                <label htmlFor="setup-account-password">Password</label>
                <Input
                  id="setup-account-password"
                  type="password"
                  value={accountPassword}
                  maxLength={128}
                  minLength={accountMode === "register" ? 8 : undefined}
                  required
                  autoComplete={accountMode === "register" ? "new-password" : "current-password"}
                  disabled={accountSubmitting}
                  onChange={(event) => setAccountPassword(event.target.value)}
                />
                {accountMode === "register" ? (
                  <>
                    <label htmlFor="setup-account-role">Account type</label>
                    <select
                      id="setup-account-role"
                      className="learner-grade-select"
                      value={accountRole}
                      disabled={accountSubmitting}
                      onChange={(event) =>
                        setAccountRole(event.target.value === "teacher" ? "teacher" : "learner")
                      }
                    >
                      <option value="learner">Learner</option>
                      <option value="teacher">Teacher</option>
                    </select>
                  </>
                ) : null}
                {accountError ? <p className="learner-form-error" role="alert">{accountError}</p> : null}
                <Button type="submit" className="primary-action" disabled={accountSubmitting}>
                  {accountSubmitting
                    ? accountMode === "register" ? "Creating account..." : "Signing in..."
                    : accountMode === "register" ? "Create account" : "Sign in"}
                </Button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export function KidokezoApp() {
  const [activeSection, setActiveSection] = useState<SectionKey>("lessons");
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [activePracticeLessonId, setActivePracticeLessonId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [accountChecked, setAccountChecked] = useState(false);
  const [syncedLearner, setSyncedLearner] = useState<Learner | null>(null);
  const [syncedVersion, setSyncedVersion] = useState(0);
  const [syncReady, setSyncReady] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState("");
  const [syncDirty, setSyncDirty] = useState(false);
  const [syncRevision, setSyncRevision] = useState(0);
  const [syncRetry, setSyncRetry] = useState(0);
  const [syncStatus, setSyncStatus] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [cleanupError, setCleanupError] = useState("");
  const syncRevisionRef = useRef(0);
  const syncAccountIdRef = useRef<string | null>(null);
  const accountRequestRef = useRef(0);
  const [profileRetry, setProfileRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    try {
      clearLocalLearnerData(window.localStorage);
    } catch {
      // oxlint-disable-next-line react/set-state-in-effect -- Keep protected learning gated after failed legacy-data cleanup.
      setCleanupError("Saved learner data could not be removed from this browser. Learning is locked until site storage is available and the old data can be cleared.");
      setAccountChecked(true);
      return () => {
        cancelled = true;
      };
    }

    getCurrentUser().then((user) => {
      if (!cancelled) {
        setBackendUser(user);
        setAccountChecked(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(window.navigator.onLine);
    updateOnlineStatus();
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    syncAccountIdRef.current = backendUser?.id ?? null;
  }, [backendUser]);

  useEffect(() => {
    if (!backendUser || backendUser.role !== "learner") {
      // oxlint-disable-next-line react/set-state-in-effect -- Clear learner data when the signed-in role is not a learner.
      setSyncedLearner(null);
      setSyncedVersion(0);
      setSyncDirty(false);
      setSyncRetry(0);
      setSyncReady(true);
      setSyncStatus("");
      setProfileLoadError("");
      return;
    }

    let cancelled = false;
    // oxlint-disable-next-line react/set-state-in-effect -- Reset profile loading whenever the authenticated account changes.
    setSyncReady(false);
    setSyncDirty(false);
    setProfileLoadError("");
    setSyncStatus("Loading this account's learner profile...");

    getSyncedLearner().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setSyncedLearner(result.record?.learner ?? null);
        setSyncedVersion(result.record?.version ?? 0);
        setSyncStatus(result.record ? "Learner profile loaded." : "Create a learner profile to continue.");
      } else {
        setSyncedLearner(null);
        setSyncedVersion(0);
        setProfileLoadError(result.error);
      }
      setSyncReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [backendUser, profileRetry]);

  useEffect(() => {
    if (
      !backendUser ||
      backendUser.role !== "learner" ||
      !syncDirty ||
      !syncedLearner
    ) return;
    if (!isOnline) {
      // oxlint-disable-next-line react/set-state-in-effect -- Keep save status aligned with the browser's offline state.
      setSyncStatus("Not saved: this session is offline. Changes remain only in memory until a connection returns.");
      return;
    }

    const userId = backendUser.id;
    const revision = syncRevision;
    const learnerToSave = syncedLearner;
    const retryDelay = syncRetry === 0 ? 500 : Math.min(1_000 * 2 ** (syncRetry - 1), 30_000);
    const timer = window.setTimeout(async () => {
      setSyncStatus("Syncing learner data...");
      const result = await saveSyncedLearner(learnerToSave, syncedVersion);
      if (syncAccountIdRef.current !== userId) return;

      if (result.ok) {
        if (!result.record) {
          setSyncStatus("The account service did not return the saved learner profile.");
          return;
        }
        setSyncedVersion(result.record.version);
        setSyncRetry(0);
        if (syncRevisionRef.current === revision) {
          setSyncDirty(false);
          setSyncStatus("Learner data is synced.");
        } else {
          setSyncStatus("Syncing your latest changes...");
        }
        return;
      }
      if ("conflictRecord" in result) {
        setSyncRetry(0);
        if (result.conflictRecord) {
          setSyncedLearner(result.conflictRecord.learner);
          setSyncedVersion(result.conflictRecord.version);
          setSyncDirty(false);
          setSyncStatus("This account was updated elsewhere. The latest server copy is now in use.");
        } else if (result.conflictRecord === null) {
          setSyncedLearner(null);
          setSyncedVersion(0);
          setSyncDirty(false);
          setSyncStatus("The account profile was removed elsewhere. Create a new profile to continue.");
        } else {
          setSyncStatus(result.error);
        }
        return;
      }
      setSyncStatus(`${result.error} Unsaved changes exist only in this open session.`);
      if (result.retryable) setSyncRetry((count) => count + 1);
    }, retryDelay);

    return () => window.clearTimeout(timer);
  }, [
    backendUser,
    isOnline,
    syncDirty,
    syncRevision,
    syncRetry,
    syncedLearner,
    syncedVersion,
  ]);

  const learner = backendUser?.role === "learner" && syncReady && !profileLoadError
    ? syncedLearner
    : null;
  const completedLessons = learner?.completedLessons ?? [];
  const preferences = learner?.preferences ?? DEFAULT_PREFERENCES;
  const lessonProgress = learner?.lessonProgress ?? {};

  const selectedLesson = selectedLessonId
    ? lessonLibrary.find((lesson) => lesson.id === selectedLessonId) ?? null
    : null;

  const markSyncedLearnerDirty = () => {
    syncRevisionRef.current += 1;
    setSyncRevision(syncRevisionRef.current);
    setSyncDirty(true);
  };

  const updateLearner = (update: (current: Learner) => Learner) => {
    if (!learner || backendUser?.role !== "learner") return;
    setSyncedLearner((current) => current ? update(current) : current);
    markSyncedLearnerDirty();
    setSyncStatus(
      isOnline
        ? "Saving changes to your learner account..."
        : "Not saved: this session is offline. Changes remain only in memory until a connection returns.",
    );
  };

  const navigateTo = (section: SectionKey, practiceLessonId?: string) => {
    if (section === "teacher" && backendUser?.role !== "teacher") return;
    setSelectedLessonId(null);
    if (section === "practice") {
      const requested = practiceLessonId ?? activePracticeLessonId;
      const allowed = requested && completedLessons.includes(requested);
      if (allowed) {
        setActivePracticeLessonId(requested);
      } else {
        const firstCompleted = lessonLibrary.find((lesson) =>
          completedLessons.includes(lesson.id),
        );
        setActivePracticeLessonId(firstCompleted?.id ?? null);
      }
    }
    setActiveSection(section);
    window.requestAnimationFrame(() => {
      document.getElementById("main-content")?.focus();
    });
  };

  const updatePreference = <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    if (!learner) return;
    updateLearner((current) => ({
      ...current,
      preferences: { ...current.preferences, [key]: value },
    }));
  };

  const recordActivity = (minutes: number) => {
    if (!learner) return;
    const now = new Date();
    const currentWeek = mondayOf(now);
    const today = dateKey(now);
    const todayWasActive = learner.lastActiveDate === today;

    updateLearner((item) => {
      const weeklyMinutes =
        item.weekStart === currentWeek ? [...item.weeklyMinutes] : [0, 0, 0, 0, 0, 0, 0];
      weeklyMinutes[todayIndex()] += minutes;
      let streak = item.streak;
      if (!todayWasActive) {
        streak = item.lastActiveDate === yesterdayKey() ? item.streak + 1 : 1;
      }
      return {
        ...item,
        weeklyMinutes,
        streak,
        lastActiveDate: today,
        weekStart: currentWeek,
      };
    });
  };

  const markLessonComplete = (lessonId: string) => {
    if (!learner) return;
    updateLearner((current) => current.completedLessons.includes(lessonId)
      ? current
      : { ...current, completedLessons: [...current.completedLessons, lessonId] });
    // Estimated time: the lesson's authored duration, not a measured stopwatch.
    const finished = lessonLibrary.find((lesson) => lesson.id === lessonId);
    recordActivity(finished?.duration ?? 8);
  };

  const recordSectionReached = (lessonId: string, sectionIndex: number) => {
    if (!learner) return;
    if ((learner.lessonProgress?.[lessonId] ?? 0) >= sectionIndex) return;
    updateLearner((current) => ({
      ...current,
      lessonProgress: { ...(current.lessonProgress ?? {}), [lessonId]: sectionIndex },
    }));
  };

  const markPracticeComplete = (lessonId: string, score: number, total: number) => {
    if (!learner) return;
    const completedAt = new Date().toISOString();
    updateLearner((current) => ({
      ...current,
      quizResults: {
        ...current.quizResults,
        [lessonId]: updateQuizResult(current.quizResults?.[lessonId], score, total, completedAt),
      },
    }));
    recordActivity(5);
  };

  const createLearner = async (name: string, grade: string): Promise<void> => {
    if (backendUser?.role !== "learner") throw new Error("Sign in with a learner account to continue.");
    const cleanName = name.trim().slice(0, 40);
    if (cleanName.length < 2) throw new Error("Enter a learner name with at least 2 characters.");
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newLearner: Learner = {
      id,
      name: cleanName,
      grade,
      completedLessons: [],
      preferences: DEFAULT_PREFERENCES,
      weeklyMinutes: [0, 0, 0, 0, 0, 0, 0],
      streak: 0,
      lastActiveDate: null,
      weekStart: mondayOf(new Date()),
      lessonProgress: {},
      quizResults: {},
    };
    const result = await saveSyncedLearner(newLearner, 0);
    if (!result.ok || !result.record) {
      throw new Error(result.ok ? "The account service did not return the saved profile." : result.error);
    }
    setSyncedLearner(result.record.learner);
    setSyncedVersion(result.record.version);
    setSyncDirty(false);
    setSyncRetry(0);
    setSyncStatus("Learner profile saved to your account.");
    setActiveSection("lessons");
  };

  const loginForAccount = async (username: string, password: string): Promise<string | null> => {
    const result = await loginAccount(username.trim(), password);
    if (!result.ok) return result.error;
    accountRequestRef.current += 1;
    setSyncedLearner(null);
    setSyncedVersion(0);
    setSyncReady(false);
    setProfileLoadError("");
    setBackendUser(result.user);
    setAccountChecked(true);
    setActiveSection(result.user.role === "teacher" ? "teacher" : "lessons");
    setSelectedLessonId(null);
    setActivePracticeLessonId(null);
    return null;
  };

  const registerForAccount = async (
    username: string,
    email: string,
    password: string,
    role: "teacher" | "learner",
  ): Promise<string | null> => {
    const result = await registerAccount({
      username: username.trim(),
      email: email.trim(),
      password,
      role,
    });
    if (!result.ok) return result.error;
    accountRequestRef.current += 1;
    setSyncedLearner(null);
    setSyncedVersion(0);
    setSyncReady(false);
    setProfileLoadError("");
    setBackendUser(result.user);
    setAccountChecked(true);
    setActiveSection(result.user.role === "teacher" ? "teacher" : "lessons");
    setSelectedLessonId(null);
    setActivePracticeLessonId(null);
    return null;
  };

  const logoutFromAccount = async () => {
    accountRequestRef.current += 1;
    await logoutAccount();
    setSyncedLearner(null);
    setSyncedVersion(0);
    setSyncDirty(false);
    setSyncReady(false);
    setBackendUser(null);
    setActiveSection("lessons");
    setSelectedLessonId(null);
    setActivePracticeLessonId(null);
  };

  if (!learner || backendUser?.role !== "learner") {
    if (backendUser?.role === "teacher") {
      return (
        <div className="app-shell">
          <main className="main-content" id="main-content" tabIndex={-1}>
            <div className="page-container">
              <TeacherSpace
                teacherId={backendUser.id}
                teacherUsername={backendUser.username}
                onSignOut={logoutFromAccount}
              />
            </div>
          </main>
        </div>
      );
    }
    return (
      <LearnerGate
        backendUser={backendUser}
        accountChecked={accountChecked}
        syncReady={syncReady}
        syncStatus={syncStatus}
        profileError={profileLoadError}
        profileExists={syncedLearner !== null}
        cleanupError={cleanupError}
        onRetryProfile={() => setProfileRetry((attempt) => attempt + 1)}
        onCreateProfile={createLearner}
        onLogin={loginForAccount}
        onRegister={registerForAccount}
        onLogout={logoutFromAccount}
      />
    );
  }

  return (
    <div
      className="app-shell"
      data-contrast={preferences.highContrast ? "high" : "standard"}
      data-text-size={preferences.textSize}
      data-reading-spacing={preferences.wideSpacing ? "wide" : "standard"}
    >
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="app-frame">
        <SideRail
          activeSection={activeSection}
          onNavigate={navigateTo}
          learner={learner}
          onSignOut={logoutFromAccount}
          canAccessTeacher={false}
        />
        <div className="app-main">
          <div className="mobile-topbar">
            <BrandMark />
            <Button
              type="button"
              variant="ghost"
              className="mobile-learner"
              onClick={logoutFromAccount}
            >
              <span className="learner-avatar" aria-hidden="true">
                {learner.name.trim().charAt(0).toLocaleUpperCase()}
              </span>
              <span>{learner.name}</span>
            </Button>
          </div>
          <main className="main-content" id="main-content" tabIndex={-1}>
            <div className="page-container">
              {syncDirty ? (
                <p
                  className={syncStatus.includes("Not saved") || syncStatus.includes("Unsaved") ? "learner-form-error" : "soft-note"}
                  role={syncStatus.includes("Not saved") || syncStatus.includes("Unsaved") ? "alert" : "status"}
                >
                  {syncStatus}
                </p>
              ) : null}
              {selectedLesson ? (
                <LessonStudy
                  key={selectedLesson.id}
                  lesson={selectedLesson}
                  preferences={preferences}
                  onBack={() => setSelectedLessonId(null)}
                  startSection={completedLessons.includes(selectedLesson.id) ? 0 : lessonProgress[selectedLesson.id] ?? 0}
                  onSectionReached={recordSectionReached}
                  onComplete={markLessonComplete}
                  onPractice={(lessonId) => {
                    navigateTo("practice", lessonId);
                  }}
                  onSettings={() => navigateTo("settings")}
                />
              ) : activeSection === "lessons" ? (
                <LearningHome
                  learner={learner}
                  completedLessons={completedLessons}
                  lessonProgress={lessonProgress}
                  searchText={searchText}
                  onSearch={setSearchText}
                  onOpenLesson={(lesson) => setSelectedLessonId(lesson.id)}
                  onViewProgress={() => navigateTo("progress")}
                />
              ) : activeSection === "practice" ? (
                <PracticeView
                  key={activePracticeLessonId ?? "no-practice"}
                  lesson={lessonLibrary.find((lesson) => lesson.id === activePracticeLessonId) ?? null}
                  hapticFeedback={preferences.hapticFeedback}
                  quizResult={
                    learner.quizResults?.[activePracticeLessonId ?? ""]
                  }
                  onComplete={markPracticeComplete}
                />
              ) : activeSection === "progress" ? (
                <ProgressView completedLessons={completedLessons} learner={learner} />
              ) : (
                <SettingsView
                  preferences={preferences}
                  onChange={updatePreference}
                  backendUser={backendUser}
                  syncStatus={syncStatus}
                  onLogout={logoutFromAccount}
                />
              )}
            </div>
          </main>
        </div>
      </div>
      <MobileNavigation
        activeSection={activeSection}
        onNavigate={navigateTo}
        canAccessTeacher={false}
      />
    </div>
  );
}