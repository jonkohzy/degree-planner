import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COURSE_BY_CODE, COURSE_CATALOG, QF_MINOR_GROUP, SEMESTERS, visibleSemesters } from '../lib/curriculum.ts';

test('Special Terms are optional, and a saved course always makes its term visible', () => {
  assert.equal(SEMESTERS.filter(({ special }) => special).length, 8);
  assert.equal(visibleSemesters([]).length, 9);
  assert.deepEqual(visibleSemesters([{ semester: 'y1s4' }], ['y1s3']).map(({ key }) => key).slice(0, 6), [
    'unscheduled', 'y1s1', 'y1s2', 'y1s3', 'y1s4', 'y2s1',
  ]);
});

test('QF minor courses are selectable with their own units and no new CS requirement tags', () => {
  for (const code of ['QF1100', 'QF2104', 'QF3101', 'QF3103', 'FIN3702A', 'FIN3716', 'ST3131', 'EC3303']) {
    const course = COURSE_BY_CODE.get(code);
    assert.equal(course?.qfMinor, true, code);
    assert.equal(course?.group, QF_MINOR_GROUP, code);
    assert.deepEqual(course?.tags, ['ue'], code);
  }
  for (const code of ['MA1511', 'MA1512', 'MA1513']) assert.equal(COURSE_BY_CODE.get(code)?.units, 2);
});

test('QF overlap courses retain their degree classification without duplicate course records', () => {
  for (const [code, tag] of [['MA1521', 'math-calculus'], ['MA1522', 'math-linear'], ['MA2001', 'math-linear'], ['ST2334', 'math-statistics']]) {
    assert.equal(COURSE_CATALOG.filter((course) => course.code === code).length, 1);
    assert.equal(COURSE_BY_CODE.get(code)?.qfMinor, true);
    assert.deepEqual(COURSE_BY_CODE.get(code)?.tags, [tag]);
  }
});
