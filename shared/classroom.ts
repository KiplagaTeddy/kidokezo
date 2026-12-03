export type Classroom = {
  id: string;
  name: string;
  createdAt: number;
};

export type ClassroomMember = {
  accountId: string;
  learner: {
    name: string;
    grade: string;
    completedLessons: string[];
    lessonProgress?: Record<string, number>;
    quizResults?: Record<string, {
      latestScore: number;
      bestScore: number;
      total: number;
      attempts: number;
      completedAt: string;
    }>;
    weeklyMinutes: number[];
  };
  version: number;
};

export type ClassroomDetails = {
  classroom: Classroom;
  members: ClassroomMember[];
};
