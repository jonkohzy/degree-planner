import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateQfMinor } from '../lib/qf-minor.ts';

const item = (code, status = 'completed', semester = 'y1s1') => ({ id: code, code, status, semester });

test('credits planned and completed courses separately; maths and upper electives are each capped at four units', () => {
  const result = evaluateQfMinor([
    item('QF1100'), item('QF2104'), item('QF3101', 'planned'),
    item('MA1521'), item('MA1522'), item('ST2334', 'planned'), item('QF3103'), item('FIN3716'),
  ]);
  assert.equal(result.completed, 16);
  assert.equal(result.planned, 20);
  assert.equal(result.slots.find(({ id }) => id === 'maths').completed, 4);
  assert.equal(result.slots.find(({ id }) => id === 'elective').completed, 4);
  assert.equal(result.overlaps.find(({ code }) => code === 'ST2334').status, 'planned');
});

test('combines two 2-unit maths courses without counting duplicates or exempted courses as passes', () => {
  const result = evaluateQfMinor([
    item('MA1511'), item('MA1511'), item('MA1512', 'planned'), item('QF1100', 'completed', 'exemptions'),
  ]);
  assert.equal(result.completed, 2);
  assert.equal(result.planned, 4);
});

test('shows backlog courses as unscheduled without awarding credit', () => {
  const result = evaluateQfMinor([
    item('MA1521', 'completed', 'unscheduled'), item('QF1100', 'planned', 'unscheduled'),
    item('QF1100', 'planned', 'y1s4'),
  ]);
  assert.equal(result.completed, 0);
  assert.equal(result.planned, 4);
  assert.deepEqual(result.slots.find(({ id }) => id === 'maths').backlog, ['MA1521']);
  assert.deepEqual(result.slots.find(({ id }) => id === 'intro').backlog, []);
  assert.equal(result.overlaps.find(({ code }) => code === 'MA1521').status, 'backlog');
});
