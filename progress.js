import { academyLessons } from './academy.js';

export const emptyProgress = () => ({
  points: 0,
  completed: [],
  bestScores: {},
  academyCompleted: [],
  academyScores: {},
  academyPathCompletedAt: {},
  academyHistory: [],
  academyPractices: []
});

export function normalizeProgress(value) {
  if (!value || typeof value !== 'object') return emptyProgress();
  return {
    points: Number.isSafeInteger(value.points) && value.points >= 0 ? value.points : 0,
    completed: Array.isArray(value.completed) ? [...new Set(value.completed.filter(item => typeof item === 'string'))] : [],
    bestScores: value.bestScores && typeof value.bestScores === 'object' && !Array.isArray(value.bestScores) ? value.bestScores : {},
    academyCompleted: Array.isArray(value.academyCompleted) ? [...new Set(value.academyCompleted.filter(item => typeof item === 'string'))] : [],
    academyScores: value.academyScores && typeof value.academyScores === 'object' && !Array.isArray(value.academyScores) ? value.academyScores : {},
    academyPathCompletedAt: value.academyPathCompletedAt && typeof value.academyPathCompletedAt === 'object' && !Array.isArray(value.academyPathCompletedAt)
      ? Object.fromEntries(Object.entries(value.academyPathCompletedAt).filter(([, date]) => typeof date === 'string' && Number.isFinite(Date.parse(date))))
      : {},
    academyHistory: Array.isArray(value.academyHistory)
      ? value.academyHistory.filter(item => item && typeof item === 'object').slice(0, 100)
      : [],
    academyPractices: Array.isArray(value.academyPractices) ? [...new Set(value.academyPractices.filter(item => typeof item === 'string'))] : []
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

export function recordAcademyAttempt(progress, lesson, score, questionIds, date = new Date()) {
  if (!Number.isInteger(score) || score < 0 || score > 5) throw new RangeError('Academy score must be between 0 and 5.');
  const next = normalizeProgress(progress);
  const passed = score >= 4;
  const firstPass = passed && !next.academyCompleted.includes(lesson.id);
  const previous = Number.isFinite(next.academyScores[lesson.id]) ? next.academyScores[lesson.id] : 0;
  next.academyScores[lesson.id] = Math.max(previous, score);
  next.academyHistory = [{
    lessonId: lesson.id,
    title: lesson.title,
    language: lesson.language,
    difficulty: lesson.difficulty,
    score,
    passed,
    date: date.toISOString(),
    questionIds: [...questionIds]
  }, ...next.academyHistory].slice(0, 100);
  if (firstPass) {
    next.academyCompleted.push(lesson.id);
    next.points += 50;
    const path = academyLessons.filter(item => item.language === lesson.language);
    if (path.length && path.every(item => next.academyCompleted.includes(item.id)) && !next.academyPathCompletedAt[lesson.language]) {
      next.academyPathCompletedAt[lesson.language] = date.toISOString();
    }
  }
  return { progress: next, firstPass };
}
