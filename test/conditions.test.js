'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isDateInCronExpression } = require('../lib/flows/conditions');

/**
 * Returns a UTC date for the given parts.
 */
function utc(year, month, day, hour, minute) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute));
}

test('plain expression', () => {
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 7, 30), '30 7 * * *'), true);
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 7, 31), '30 7 * * *'), false);
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 8, 30), '30 7 * * *'), false);
});

test('ranges and steps', () => {
  // 2026-03-10 is a Tuesday, 2026-03-14 a Saturday.
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 9, 45), '*/15 8-10 * * 1-5'), true);
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 9, 50), '*/15 8-10 * * 1-5'), false);
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 11, 0), '*/15 8-10 * * 1-5'), false);
  assert.equal(isDateInCronExpression(utc(2026, 3, 14, 9, 45), '*/15 8-10 * * 1-5'), false);
  assert.equal(isDateInCronExpression(utc(2026, 6, 1, 0, 0), '0 0 1 6,12 *'), true);
});

test('L in day of month', () => {
  assert.equal(isDateInCronExpression(utc(2026, 4, 30, 7, 0), '0 7 L * *'), true);
  assert.equal(isDateInCronExpression(utc(2026, 4, 29, 7, 0), '0 7 L * *'), false);
  assert.equal(isDateInCronExpression(utc(2026, 2, 28, 7, 0), '0 7 L * *'), true);
  assert.equal(isDateInCronExpression(utc(2028, 2, 28, 7, 0), '0 7 L * *'), false);
  assert.equal(isDateInCronExpression(utc(2028, 2, 29, 7, 0), '0 7 L * *'), true);
  assert.equal(isDateInCronExpression(utc(2026, 12, 31, 7, 0), '0 7 L * *'), true);
  assert.equal(isDateInCronExpression(utc(2026, 4, 15, 7, 0), '0 7 L,15 * *'), true);
});

test('<weekday>L in day of week', () => {
  // Last Friday of March 2026 is the 27th.
  assert.equal(isDateInCronExpression(utc(2026, 3, 27, 7, 0), '0 7 * * 5L'), true);
  assert.equal(isDateInCronExpression(utc(2026, 3, 20, 7, 0), '0 7 * * 5L'), false);
  assert.equal(isDateInCronExpression(utc(2026, 3, 26, 7, 0), '0 7 * * 5L'), false);
});

test('timezone', () => {
  assert.equal(isDateInCronExpression(utc(2026, 1, 10, 12, 30), '30 7 * * *', 'America/New_York'), true);
  assert.equal(isDateInCronExpression(utc(2026, 1, 10, 7, 30), '30 7 * * *', 'America/New_York'), false);
});

test('midnight', () => {
  assert.equal(isDateInCronExpression(utc(2026, 3, 10, 0, 0), '0 0 * * *'), true);
});

test('invalid expression throws', () => {
  assert.throws(() => isDateInCronExpression(utc(2026, 3, 10, 7, 30), '61 7 * * *'));
});
