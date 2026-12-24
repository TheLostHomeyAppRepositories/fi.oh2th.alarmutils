'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  isToday, isTomorrow, isThisWeek, isNextWeek
} = require('../lib/helpers');

const COPENHAGEN = 'Europe/Copenhagen';
const NEW_YORK = 'America/New_York';

/**
 * Sets the current time for the rest of the test.
 */
function setNow(t, iso) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(iso) });
}

test('today and tomorrow just after local midnight', (t) => {
  setNow(t, '2025-09-08T12:30:00+02:00');
  for (const time of ['00:00', '00:01', '01:05', '01:59', '02:00', '23:59']) {
    const next = new Date(`2025-09-09T${time}:00+02:00`);
    assert.equal(isTomorrow(next, COPENHAGEN), true, time);
    assert.equal(isToday(next, COPENHAGEN), false, time);
  }
  assert.equal(isToday(new Date('2025-09-08T23:59:00+02:00'), COPENHAGEN), true);
  assert.equal(isTomorrow(new Date('2025-09-10T00:00:00+02:00'), COPENHAGEN), false);
});

test('current time just after local midnight', (t) => {
  setNow(t, '2025-09-09T00:30:00+02:00');
  assert.equal(isToday(new Date('2025-09-09T07:00:00+02:00'), COPENHAGEN), true);
  assert.equal(isTomorrow(new Date('2025-09-09T07:00:00+02:00'), COPENHAGEN), false);
  assert.equal(isTomorrow(new Date('2025-09-10T07:00:00+02:00'), COPENHAGEN), true);
});

test('timezone behind UTC', (t) => {
  setNow(t, '2025-09-08T12:30:00-04:00');
  assert.equal(isToday(new Date('2025-09-08T21:00:00-04:00'), NEW_YORK), true);
  assert.equal(isTomorrow(new Date('2025-09-08T21:00:00-04:00'), NEW_YORK), false);
  assert.equal(isTomorrow(new Date('2025-09-09T21:00:00-04:00'), NEW_YORK), true);
});

test('week changes at local midnight between Sunday and Monday', (t) => {
  // 2025-09-14 is a Sunday.
  setNow(t, '2025-09-14T12:00:00+02:00');
  assert.equal(isThisWeek(new Date('2025-09-08T00:00:00+02:00'), COPENHAGEN), true);
  assert.equal(isThisWeek(new Date('2025-09-07T23:59:00+02:00'), COPENHAGEN), false);
  assert.equal(isThisWeek(new Date('2025-09-14T23:59:00+02:00'), COPENHAGEN), true);
  assert.equal(isThisWeek(new Date('2025-09-15T00:30:00+02:00'), COPENHAGEN), false);
  assert.equal(isNextWeek(new Date('2025-09-14T23:59:00+02:00'), COPENHAGEN), false);
  assert.equal(isNextWeek(new Date('2025-09-15T00:30:00+02:00'), COPENHAGEN), true);
  assert.equal(isNextWeek(new Date('2025-09-21T23:59:00+02:00'), COPENHAGEN), true);
  assert.equal(isNextWeek(new Date('2025-09-22T00:30:00+02:00'), COPENHAGEN), false);
});

test('daylight saving changes', async (t) => {
  await t.test('start, 2026-03-29', (t2) => {
    setNow(t2, '2026-03-28T23:30:00+01:00');
    assert.equal(isTomorrow(new Date('2026-03-29T00:30:00+01:00'), COPENHAGEN), true);
    assert.equal(isTomorrow(new Date('2026-03-29T23:30:00+02:00'), COPENHAGEN), true);
    assert.equal(isTomorrow(new Date('2026-03-30T00:30:00+02:00'), COPENHAGEN), false);
    assert.equal(isNextWeek(new Date('2026-03-30T00:30:00+02:00'), COPENHAGEN), true);
  });
  await t.test('end, 2026-10-25', (t2) => {
    setNow(t2, '2026-10-25T00:30:00+02:00');
    assert.equal(isToday(new Date('2026-10-25T23:30:00+01:00'), COPENHAGEN), true);
    assert.equal(isTomorrow(new Date('2026-10-25T23:30:00+01:00'), COPENHAGEN), false);
    assert.equal(isTomorrow(new Date('2026-10-26T00:30:00+01:00'), COPENHAGEN), true);
    assert.equal(isNextWeek(new Date('2026-10-26T00:30:00+01:00'), COPENHAGEN), true);
  });
});

test('year change', (t) => {
  setNow(t, '2025-12-31T12:00:00+01:00');
  assert.equal(isTomorrow(new Date('2026-01-01T00:30:00+01:00'), COPENHAGEN), true);
  assert.equal(isThisWeek(new Date('2026-01-01T00:30:00+01:00'), COPENHAGEN), true);
});
