export const emptyProgress = () => ({ points: 0, completed: [], bestScores: {} });

export function normalizeProgress(value) {
  if (!value || typeof value !== 'object') return emptyProgress();
  return {
    points: Number.isSafeInteger(value.points) && value.points >= 0 ? value.points : 0,
    completed: Array.isArray(value.completed) ? [...new Set(value.completed.filter(item => typeof item === 'string'))] : [],
    bestScores: value.bestScores && typeof value.bestScores === 'object' && !Array.isArray(value.bestScores) ? value.bestScores : {}
  };
}

export function completeActivity(progress, id, points, score) {
  const next = normalizeProgress(progress);
  const firstTime = !next.completed.includes(id);
  if (firstTime) {
    next.completed.push(id);
    next.points += points;
  }
  if (typeof score === 'number' && Number.isFinite(score)) {
    const previous = next.bestScores[id];
    next.bestScores[id] = Math.max(typeof previous === 'number' && Number.isFinite(previous) ? previous : 0, score);
  }
  return { progress: next, firstTime };
}

export function scoreAnswers(questions, answers) {
  return questions.reduce((score, question, index) => score + (question.answer === answers[index] ? 1 : 0), 0);
}
