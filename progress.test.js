import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { completeActivity, emptyProgress, normalizeProgress, scoreAnswers } from './progress.js';
import { topics, trivia, codingQuiz, badges } from './data.js';
import { academyLanguages, academyDifficulties, academyLessons } from './academy.js';

test('activities award points only once and retain the best score', () => {
  const first = completeActivity(emptyProgress(), 'quiz-ai', 30, 2);
  assert.equal(first.firstTime, true);
  const replay = completeActivity(first.progress, 'quiz-ai', 30, 3);
  assert.equal(replay.firstTime, false);
  assert.equal(replay.progress.points, 30);
  assert.deepEqual(replay.progress.completed, ['quiz-ai']);
  assert.equal(replay.progress.bestScores['quiz-ai'], 3);
  assert.equal(completeActivity(replay.progress, 'quiz-ai', 30, 1).progress.bestScores['quiz-ai'], 3);
});

test('invalid saved progress falls back to safe defaults', () => {
  assert.deepEqual(normalizeProgress(null), emptyProgress());
  assert.deepEqual(normalizeProgress({ points: -1, completed: ['memory', 'memory', 3], bestScores: null }), {
    points: 0,
    completed: ['memory'],
    bestScores: {},
    academyCompleted: [],
    academyScores: {},
    academyHistory: [],
    academyPractices: []
  });
});

test('quiz scoring counts only correct answers', () => {
  const questions = [{ answer: 0 }, { answer: 2 }, { answer: 1 }];
  assert.equal(scoreAnswers(questions, [0, 1, 1]), 2);
  assert.equal(scoreAnswers(questions, []), 0);
});

test('all quiz questions have valid answers and badges respond to progress', () => {
  for (const questions of [...topics.map(topic => topic.questions), trivia, codingQuiz]) {
    for (const question of questions) {
      assert.ok(question.answer >= 0 && question.answer < question.options.length);
      assert.ok(question.explanation);
    }
  }
  assert.equal(badges.find(badge => badge.id === 'first').earned(emptyProgress()), false);
  assert.equal(badges.find(badge => badge.id === 'first').earned(completeActivity(emptyProgress(), 'memory', 30).progress), true);
});

test('Coding Academy includes four languages, four difficulties, and valid question banks', () => {
  assert.equal(academyLanguages.length, 4);
  assert.equal(academyDifficulties.length, 4);
  assert.equal(academyLessons.length, 16);
  for (const language of academyLanguages) {
    for (const difficulty of academyDifficulties) {
      const lessons = academyLessons.filter(lesson => lesson.language === language.id && lesson.difficulty === difficulty);
      assert.equal(lessons.length, 1);
    }
  }
  for (const lesson of academyLessons) {
    assert.ok(lesson.objectives.length >= 2);
    assert.ok(lesson.explanation);
    assert.ok(lesson.example);
    assert.ok(lesson.practice);
    assert.ok(lesson.questions.length >= 5);
    for (const question of lesson.questions) {
      assert.equal(question.options.length, 4);
      assert.ok(question.answer >= 0 && question.answer < 4);
      assert.ok(question.explanation);
    }
  }
});
