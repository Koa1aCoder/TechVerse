import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { isValidTimeZone, timeInZone, timeZoneOptions } from './profiles.js';
import { timeGreeting } from './welcome.js';

test('clock and greeting reflect four world time zones', () => {
  const instant = new Date('2026-01-15T12:00:00Z');
  for (const [zone, hour, greeting] of [
    ['America/New_York', 7, 'Good morning'],
    ['Europe/London', 12, 'Good afternoon'],
    ['Asia/Tokyo', 21, 'Good evening'],
    ['Australia/Sydney', 23, 'Good evening']
  ]) {
    assert.equal(timeInZone(instant, zone).hour, hour);
    assert.equal(timeGreeting(instant, zone), greeting);
    assert.ok(timeInZone(instant, zone).text);
    assert.ok(timeZoneOptions(zone).includes(zone));
  }
});

test('clock follows daylight saving changes in New York, London, and Sydney', () => {
  assert.equal(timeInZone(new Date('2026-03-08T06:59:00Z'), 'America/New_York').hour, 1);
  assert.equal(timeInZone(new Date('2026-03-08T07:00:00Z'), 'America/New_York').hour, 3);
  assert.equal(timeInZone(new Date('2026-03-29T00:59:00Z'), 'Europe/London').hour, 0);
  assert.equal(timeInZone(new Date('2026-03-29T01:00:00Z'), 'Europe/London').hour, 2);
  assert.equal(timeInZone(new Date('2026-04-04T15:30:00Z'), 'Australia/Sydney').hour, 2);
  assert.equal(timeInZone(new Date('2026-04-04T16:30:00Z'), 'Australia/Sydney').hour, 2);
});

test('clock date follows the selected time zone across midnight and year boundaries', () => {
  const instant = new Date('2026-12-31T16:30:00Z');
  for (const zone of ['America/New_York', 'Asia/Tokyo']) {
    const expected = new Intl.DateTimeFormat(undefined, { timeZone: zone, year: 'numeric', month: 'short', day: 'numeric' }).format(instant);
    assert.equal(timeInZone(instant, zone).dateText, expected);
  }
  assert.notEqual(timeInZone(instant, 'America/New_York').dateText, timeInZone(instant, 'Asia/Tokyo').dateText);
});

test('invalid manual time zones are rejected', () => {
  assert.equal(isValidTimeZone('system'), true);
  assert.equal(isValidTimeZone('UTC'), true);
  assert.equal(isValidTimeZone('not/a-zone'), false);
  assert.equal(isValidTimeZone(undefined), false);
});
