import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_PLAN, evaluatePlan } from '../lib/planner.ts';

const item = (code, semester, status = 'planned') => ({ id: `${code}-${semester}`, code, semester, status });

test('backlog entries earn units and satisfy requirements only when scheduled', () => {
  const items = [item('CDE2501', 'unscheduled', 'completed'), item('CS1101S', 'unscheduled')];
  const backlog = evaluatePlan(items, EMPTY_PLAN.settings);
  assert.equal(backlog.uniqueUnits, 0);
  assert.equal(backlog.completedUnits, 0);
  assert.equal(backlog.plannedRules, 0);

  const scheduled = evaluatePlan([
    ...items, item('CDE2501', 'y1s3'), item('CS1101S', 'y1s1', 'completed'),
  ], EMPTY_PLAN.settings);
  assert.equal(scheduled.uniqueUnits, 8);
  assert.equal(scheduled.completedUnits, 4);
  assert.equal(scheduled.rules.find(({ id }) => id === 'ge-singapore').current, 4);
  assert.equal(scheduled.rules.find(({ id }) => id === 'ge-singapore').completed, false);
  assert.equal(scheduled.rules.find(({ id }) => id === 'ge-digital').completed, true);
});
