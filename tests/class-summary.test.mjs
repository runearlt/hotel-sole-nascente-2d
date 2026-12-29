import test from 'node:test';
import assert from 'node:assert/strict';
import { summarise, toCsv } from '../public/class-summary.js';

const notebook = { student: 'Maria Rossi', exportedAt: '2026-12-08T10:00:00Z', state: { hints: { 'hotel-demand': 2, bakery: 1 }, log: [{ kind: 'question' }, { kind: 'question' }, { kind: 'case_work' }],
  caseHotel: { demand: { intercept: 262, slope: -1.3333 }, mr: { tr: -1.3333, mr: -2.6667 }, elasticity: { value: -1.85, explanation: 'A 1% rise…' },
    interpretation: { price: 160, requested: 76.5, sold: 76.5, revenue: 12240, reflection: '=HYPERLINK("x") I chose 160' } },
  breakfast: { decision: { bakers: 2 } }, winery: { choice: 'house' } } };

test('class summary reads a completed notebook export', () => {
  const r = summarise('maria.json', notebook);
  assert.equal(r.student, 'Maria Rossi'); assert.equal(r.steps, 4); assert.equal(r.complete, true);
  assert.equal(r.hints, 2); assert.equal(r.questions, 2); assert.equal(r.price, 160); assert.equal(r.bakery, '2 bakers'); assert.equal(r.wine, 'House');
});

test('class summary falls back to the file name and rejects other JSON', () => {
  assert.equal(summarise('s123.json', { state: { caseHotel: {} } }).student, 's123');
  assert.equal(summarise('s123.json', { state: { caseHotel: {} } }).steps, 0);
  assert.throws(() => summarise('x.json', { hello: 1 }), /Not a Hotel Sole Nascente/);
});

test('CSV export quotes text and neutralises spreadsheet formulas', () => {
  const csv = toCsv([summarise('maria.json', notebook)]);
  assert.match(csv.split('\n')[0], /^Student,Steps done/);
  assert.match(csv, /"'=HYPERLINK\(""x""\) I chose 160"/);
  assert.match(csv, /,160,76\.5,76\.5,12240,-1\.85,/);
});
