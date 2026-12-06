import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCalendarDate } from '../../../contracts/calendar.ts';
import { formatRubles, parseRubles } from './money.ts';

test('ruble input and formatting use whole amounts', () => {
  assert.equal(parseRubles(' 1250 '), 1250);
  assert.equal(parseRubles('10000000000'), 10_000_000_000);
  assert.match(formatRubles(1250), /^1\s250\s₽$/);
});

test('ruble input rejects fractional amounts and values outside the supported range', () => {
  for (const value of ['0', '-1', '12,35', '12.00', '1e3', '10000000001', '']) {
    assert.equal(parseRubles(value), null);
  }
});

test('calendar dates must exist and use their canonical form', () => {
  assert.equal(isCalendarDate('2028-02-29'), true);
  for (const value of ['2026-02-29', '2026-11-31', '2026-1-01', '0000-01-01', null]) {
    assert.equal(isCalendarDate(value), false);
  }
});
