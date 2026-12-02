export type QuizResult = {
  latestScore: number;
  bestScore: number;
  total: number;
  attempts: number;
  completedAt: string;
};

export function updateQuizResult(
  previous: QuizResult | undefined,
  score: number,
  total: number,
  completedAt: string,
): QuizResult {
  const previousResult = previous?.total === total ? previous : undefined;
  return {
    latestScore: score,
    bestScore: previousResult ? Math.max(previousResult.bestScore, score) : score,
    total,
    attempts: previousResult ? previousResult.attempts + 1 : 1,
    completedAt,
  };
}
