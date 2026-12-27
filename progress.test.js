import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { completeActivity, emptyProgress, normalizeProgress, scoreAnswers, recordAcademyAttempt } from './progress.js';
import { topics, trivia, codingQuiz, badges } from './data.js';
import { academyLanguages, academyDifficulties, academyLessons, createAcademyQuiz, highlightAcademyCode, searchAcademyLessons } from './academy.js';

test('academy search matches language and topic across tracks and filters difficulty', () => {
  assert.deepEqual(searchAcademyLessons('python', 'Beginner').map(lesson => lesson.id), ['py-beginner']);
  assert.ok(searchAcademyLessons('filter', 'Medium').some(lesson => lesson.id === 'js-medium'));
  assert.deepEqual(searchAcademyLessons('python', 'Hard').map(lesson => lesson.id), ['py-hard']);
  assert.equal(searchAcademyLessons('no such lesson').length, 0);
  assert.equal(searchAcademyLessons('', 'Intermediate').length, 4);
});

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
    academyPathCompletedAt: {},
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
    assert.ok(lesson.questions.length >= 6);
    for (const question of lesson.questions) {
      assert.equal(question.options.length, 4);
      assert.ok(question.answer >= 0 && question.answer < 4);
      assert.ok(question.explanation);
    }
  }
});

test('academy retries use different question combinations and preserve correct choices', () => {
  for (const lesson of academyLessons) {
    let previous = [];
    for (let attempt = 0; attempt < 10; attempt++) {
      const quiz = createAcademyQuiz(lesson, previous, () => 0.5);
      assert.equal(quiz.length, 5);
      const ids = quiz.map(question => question.q);
      assert.equal(new Set(ids).size, 5);
      if (previous.length) assert.notDeepEqual([...ids].sort(), [...previous].sort());
      for (const question of quiz) {
        const original = lesson.questions.find(item => item.q === question.q);
        assert.equal(question.choices.length, 4);
        assert.equal(question.choices[question.answer], original.options[original.answer]);
      }
      previous = ids;
    }
  }
});

test('academy records failures and awards XP only for the first pass', () => {
  const lesson = academyLessons[0];
  const date = new Date('2026-01-01T00:00:00Z');
  const failed = recordAcademyAttempt(emptyProgress(), lesson, 3, ['one'], date);
  assert.equal(failed.firstPass, false);
  assert.equal(failed.progress.points, 0);
  assert.deepEqual(failed.progress.academyCompleted, []);
  const passed = recordAcademyAttempt(failed.progress, lesson, 4, ['two'], date);
  assert.equal(passed.firstPass, true);
  assert.equal(passed.progress.points, 50);
  assert.deepEqual(passed.progress.academyCompleted, [lesson.id]);
  const replay = recordAcademyAttempt(passed.progress, lesson, 5, ['three'], date);
  assert.equal(replay.firstPass, false);
  assert.equal(replay.progress.points, 50);
  assert.equal(replay.progress.academyScores[lesson.id], 5);
  assert.deepEqual(replay.progress.academyHistory.map(item => item.score), [5, 4, 3]);
  assert.deepEqual(replay.progress.academyHistory[0].questionIds, ['three']);
  assert.throws(() => recordAcademyAttempt(emptyProgress(), lesson, 6, [], date), RangeError);
});

test('academy records a path completion date only after the final lesson is passed', () => {
  const lessons = academyLessons.filter(lesson => lesson.language === 'python');
  let progress = emptyProgress();
  for (const lesson of lessons.slice(0, -1)) {
    progress = recordAcademyAttempt(progress, lesson, 4, [], new Date('2026-01-01T00:00:00Z')).progress;
    assert.equal(progress.academyPathCompletedAt.python, undefined);
  }
  const failed = recordAcademyAttempt(progress, lessons.at(-1), 3, [], new Date('2026-01-02T00:00:00Z')).progress;
  assert.equal(failed.academyPathCompletedAt.python, undefined);
  const completed = recordAcademyAttempt(failed, lessons.at(-1), 4, [], new Date('2026-01-03T00:00:00Z')).progress;
  assert.equal(completed.academyPathCompletedAt.python, '2026-01-03T00:00:00.000Z');
  const replay = recordAcademyAttempt(completed, lessons.at(-1), 5, [], new Date('2026-01-04T00:00:00Z')).progress;
  assert.equal(replay.academyPathCompletedAt.python, '2026-01-03T00:00:00.000Z');
  const legacy = normalizeProgress({ academyCompleted: lessons.map(lesson => lesson.id) });
  assert.equal(legacy.academyPathCompletedAt.python, undefined);
  assert.equal(recordAcademyAttempt(legacy, lessons[0], 5, [], new Date('2026-01-04T00:00:00Z')).progress.academyPathCompletedAt.python, undefined);
  assert.deepEqual(normalizeProgress({ academyPathCompletedAt: { python: 'invalid' } }).academyPathCompletedAt, {});
});

test('academy badges reflect completed lessons', () => {
  const first = badges.find(badge => badge.id === 'academy-first');
  const graduate = badges.find(badge => badge.id === 'academy-javascript');
  const progress = emptyProgress();
  assert.equal(first.earned(progress), false);
  progress.academyCompleted = academyLessons.filter(lesson => lesson.language === 'javascript').map(lesson => lesson.id);
  assert.equal(first.earned(progress), true);
  assert.equal(graduate.earned(progress), true);
  progress.academyCompleted.pop();
  assert.equal(graduate.earned(progress), false);
});

test('academy syntax highlighting escapes HTML without changing highlighted strings', () => {
  const js = highlightAcademyCode('const text = "class 42";', 'javascript');
  assert.match(js, /<span class="code-keyword">const<\/span>/);
  assert.match(js, /<span class="code-string">&quot;class 42&quot;<\/span>/);
  assert.equal(highlightAcademyCode('<h1>Hi</h1>', 'html'),
    '<span class="code-keyword">&lt;h1&gt;</span>Hi<span class="code-keyword">&lt;/h1&gt;</span>');
  assert.match(highlightAcademyCode('.card { color: #fff; }', 'css'), /<span class="code-keyword">color<\/span>/);
});
