import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { avatarOptions, emptyProfile, normalizeProfile } from './profiles.js';
import { completedDailyChallenge, renderWelcomeCenter, timeGreeting } from './welcome.js';

test('welcome greeting follows the local hour', () => {
  assert.equal(timeGreeting(new Date(2026, 0, 1, 0)), 'Good morning');
  assert.equal(timeGreeting(new Date(2026, 0, 1, 11)), 'Good morning');
  assert.equal(timeGreeting(new Date(2026, 0, 1, 12)), 'Good afternoon');
  assert.equal(timeGreeting(new Date(2026, 0, 1, 17)), 'Good evening');
});

test('daily challenge reflects a locally dated passing quiz, including older profiles', () => {
  const today = new Date(2026, 0, 2, 12);
  const yesterday = new Date(2026, 0, 1, 23).toISOString();
  const thisMorning = new Date(2026, 0, 2, 1).toISOString();
  const profile = emptyProfile();
  assert.equal(completedDailyChallenge(profile, today), false);
  profile.progress.academyHistory = [{ passed: true, date: yesterday }, { passed: false, date: thisMorning }];
  assert.equal(completedDailyChallenge(profile, today), false);
  profile.progress.academyHistory.push({ passed: true, date: thisMorning });
  assert.equal(completedDailyChallenge(profile, today), true);
  profile.progress.academyHistory = [];
  profile.lastAcademyPassAt = thisMorning;
  assert.equal(completedDailyChallenge(normalizeProfile(profile), today), true);
  assert.equal(completedDailyChallenge(normalizeProfile(profile), new Date(2026, 0, 3, 0)), false);
  assert.equal(normalizeProfile({ lastAcademyPassAt: 'invalid' }).lastAcademyPassAt, null);
});

test('welcome center uses profile data and exposes real routes and challenge progress', () => {
  const profile = emptyProfile();
  const html = renderWelcomeCenter({ profile, date: new Date(2026, 0, 2, 12), escapeHTML: value => String(value), avatarContent: () => '✦' });
  assert.match(html, /Welcome back, Explorer!/);
  assert.match(html, /aria-valuenow="0"/);
  for (const route of ['ai', 'coding', 'academy', 'account']) assert.ok(html.includes(`href="#${route}"`));
  assert.match(html, /No picture yet/);
  for (const avatar of avatarOptions) assert.ok(html.includes(`data-action="choose-avatar:${avatar}"`));
  assert.match(html, /data-action="choose-avatar:✦"[^>]+aria-pressed="true"/);
  profile.picture = 'data:image/png;base64,YQ==';
  const withPicture = renderWelcomeCenter({ profile, escapeHTML: value => String(value), avatarContent: () => 'photo' });
  assert.doesNotMatch(withPicture, /data-action="choose-avatar:✦"[^>]+aria-pressed="true"/);
});

test('daily discovery can reflect the most recently attempted language', () => {
  const profile = emptyProfile();
  profile.progress.academyHistory = [{ language: 'python' }];
  const html = renderWelcomeCenter({ profile, date: new Date(2026, 0, 1, 12), escapeHTML: String, avatarContent: () => 'avatar' });
  assert.match(html, /Inspired by your Python learning/);
  assert.match(html, /Guido van Rossum/);
});
