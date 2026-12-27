import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  activeProfile, addNotice, completeCourse, createProfile, currentStreak, emptyProfile, isGitHubUrl, normalizeUserState,
  queueDailyReminders, recordLearningDay, recordPlayedGame, switchProfile, toggleSavedDiscovery, updateProfile, xpLevel
} from './profiles.js';

const day = value => new Date(`${value}T12:00:00`);

test('profiles keep learning progress independent and can be switched', () => {
  let state = normalizeUserState(null);
  const firstId = state.activeProfileId;
  state = { ...state, profiles: state.profiles.map(profile => ({ ...profile, progress: { points: 90, completed: [], bestScores: {} } })) };
  const added = createProfile(state, '  Sam  ', '🚀');
  assert.equal(added.created, true);
  assert.equal(activeProfile(added.state).name, 'Sam');
  assert.equal(activeProfile(added.state).progress.points, 0);
  const switched = switchProfile(added.state, firstId);
  assert.equal(activeProfile(switched).progress.points, 90);
});

test('profiles validate names and avatar choices', () => {
  const state = normalizeUserState({ activeProfileId: 'a', profiles: [{ id: 'a', name: 'Alex', avatar: '<script>' }] });
  assert.equal(activeProfile(state).avatar, '✦');
  assert.equal(createProfile(state, '   ').created, false);
  const updated = updateProfile(state, 'a', '  New name  ', '🤖');
  assert.equal(activeProfile(updated).name, 'New name');
  assert.equal(activeProfile(updateProfile(updated, 'a', 'Another', '<script>')).avatar, '🤖');
  const withNewAvatar = updateProfile(updated, 'a', 'Alex', '🐙');
  assert.equal(activeProfile(normalizeUserState(withNewAvatar)).avatar, '🐙');
  assert.equal(activeProfile(createProfile(state, 'New explorer', '👾').state).avatar, '👾');
});

test('daily streak increments on consecutive days and resets after a gap', () => {
  const first = recordLearningDay(emptyProfile(), day('2026-03-10'));
  const sameDay = recordLearningDay(first, day('2026-03-10'));
  const consecutive = recordLearningDay(sameDay, day('2026-03-11'));
  const afterGap = recordLearningDay(consecutive, day('2026-03-13'));
  assert.equal(sameDay.streak.days, 1);
  assert.equal(consecutive.streak.days, 2);
  assert.equal(afterGap.streak.days, 1);
  assert.equal(currentStreak(consecutive, day('2026-03-13')), 0);
  assert.equal(currentStreak(consecutive, day('2026-03-12')), 2);
});

test('saved discoveries toggle and courses award XP only once', () => {
  const saved = toggleSavedDiscovery(emptyProfile(), 'ai');
  assert.deepEqual(saved.savedDiscoveries, ['ai']);
  assert.deepEqual(toggleSavedDiscovery(saved, 'ai').savedDiscoveries, []);
  const first = completeCourse(saved, 'ai', day('2026-03-10'));
  const repeat = completeCourse(first.profile, 'ai', day('2026-03-11'));
  assert.equal(first.firstTime, true);
  assert.equal(repeat.firstTime, false);
  assert.equal(repeat.profile.progress.points, 50);
  assert.equal(repeat.profile.streak.days, 2);
});

test('recent games are unique, newest-first, and XP maps to levels', () => {
  let profile = emptyProfile();
  for (const id of ['trivia', 'memory', 'coding', 'trivia']) profile = recordPlayedGame(profile, id, day('2026-03-10'));
  assert.deepEqual(profile.recentGames, ['trivia', 'coding', 'memory']);
  const restored = activeProfile(normalizeUserState({ activeProfileId: 'p', profiles: [{ ...profile, id: 'p' }] }));
  assert.deepEqual(restored.recentGames, ['trivia', 'coding', 'memory']);
  assert.deepEqual(xpLevel(99), { level: 1, current: 99, next: 100, percent: 99 });
  assert.deepEqual(xpLevel(100), { level: 2, current: 0, next: 100, percent: 0 });
});

test('local control center profile data survives normalization and learning activity', () => {
  const created = createProfile(normalizeUserState(null), 'Sam');
  const original = {
    ...activeProfile(created.state),
    username: 'sam_1',
    bio: 'Learning code',
    picture: 'data:image/png;base64,YQ==',
    avatarFrame: 'gold',
    goals: [{ id: 'g1', title: 'Learn Python', done: false }],
    projects: [{ id: 'p1', title: 'Project', technologies: 'HTML', github: 'https://github.com/user/repo' }],
    savedLessons: ['py-beginner'],
    settings: { ...activeProfile(created.state).settings, appearance: 'light', themeColor: 'purple', fontSize: 'large', timeZone: 'Asia/Tokyo' }
  };
  const restored = recordLearningDay(original, day('2026-03-10'));
  assert.ok(restored.createdAt);
  assert.equal(restored.username, 'sam_1');
  assert.equal(restored.picture, original.picture);
  assert.equal(restored.avatarFrame, 'gold');
  assert.deepEqual(restored.goals, original.goals);
  assert.deepEqual(restored.projects, original.projects);
  assert.deepEqual(restored.savedLessons, ['py-beginner']);
  assert.equal(restored.settings.appearance, 'light');
  assert.equal(restored.settings.themeColor, 'purple');
  assert.equal(restored.settings.fontSize, 'large');
  assert.equal(restored.settings.timeZone, 'Asia/Tokyo');
  assert.equal(activeProfile(normalizeUserState({ profiles: [{ id: 'p', settings: { timeZone: 'not/a-zone' } }] })).settings.timeZone, 'system');
});

test('portfolio links reject unsafe and misleading URLs', () => {
  assert.equal(isGitHubUrl('https://github.com/user/repo'), true);
  for (const url of ['javascript:alert(1)', 'http://github.com/user', 'https://github.com.evil.example/repo', 'https://user:pass@github.com/repo', 'not a url']) {
    assert.equal(isGitHubUrl(url), false);
  }
  const restored = activeProfile(normalizeUserState({ profiles: [{ id: 'p', name: 'Test', projects: [{ id: 'x', title: 'Unsafe', github: 'javascript:alert(1)' }], picture: 'data:image/svg+xml;base64,YQ==' }] }));
  assert.equal(restored.projects[0].github, '');
  assert.equal(restored.picture, '');
  assert.equal(restored.createdAt, null);
});

test('local reminders appear at most once per day and honor per-profile preferences', () => {
  const first = queueDailyReminders(emptyProfile(), day('2026-03-10'));
  assert.equal(first.notices.length, 2);
  assert.equal(queueDailyReminders(first, day('2026-03-10')).notices.length, 2);
  const next = queueDailyReminders(first, day('2026-03-11'));
  assert.equal(next.notices.length, 4);
  const learned = recordLearningDay(emptyProfile(), day('2026-03-10'));
  assert.deepEqual(queueDailyReminders(learned, day('2026-03-10')).notices.map(notice => notice.message), ['Try a challenge in Tech Games.']);
  const muted = { ...first, settings: { ...first.settings, notifications: { ...first.settings.notifications, dailyReminders: false, challengeReminders: false, achievements: false, learningAlerts: false } } };
  assert.equal(queueDailyReminders(muted, day('2026-03-12')).notices.length, 2);
  assert.equal(addNotice(muted, 'achievements', 'Badge earned', day('2026-03-12')).notices.length, 2);
  assert.equal(addNotice(muted, 'learningAlerts', 'Quiz passed', day('2026-03-12')).notices.length, 2);
  assert.equal(addNotice(first, 'achievements', 'Badge earned', day('2026-03-12')).notices[0].message, 'Badge earned');
  assert.equal(addNotice(first, 'learningAlerts', 'Quiz passed', day('2026-03-12')).notices[0].message, 'Quiz passed');
  assert.throws(() => addNotice(first, 'unknown', 'Invalid'), /Unknown notification type/);
});
