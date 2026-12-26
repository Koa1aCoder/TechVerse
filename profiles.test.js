import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  activeProfile, completeCourse, createProfile, currentStreak, emptyProfile, normalizeUserState,
  recordLearningDay, recordPlayedGame, switchProfile, toggleSavedDiscovery, updateProfile, xpLevel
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
