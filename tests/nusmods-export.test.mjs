import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNusModsPlannerExport, DEFAULT_START_YEAR, parseNusModsStartYear } from '../lib/nusmods-export.ts';

test('exports the whole four-year plan in NUSMods Planner format', () => {
  const items = [
    { code: 'CS1101S', semester: 'y1s1', status: 'completed', requisitesOpen: { preclusion: true } },
    { code: 'GEC1028', semester: 'unscheduled' },
    { code: 'CS1231S', semester: 'y1s1' },
    { code: 'CS2109S', semester: 'y2s2' },
    { code: 'CS3230', semester: 'y3s1' },
    { code: 'CP3107', semester: 'y4s1' },
    { code: 'CP3880', semester: 'unscheduled' },
  ];
  assert.deepEqual(buildNusModsPlannerExport(items, DEFAULT_START_YEAR), {
    minYear: '2025/2026', maxYear: '2028/2029', iblocs: false, ignorePrereqCheck: false,
    modules: {
      '0': { id: '0', year: '2025/2026', semester: 1, index: 0, moduleCode: 'CS1101S' },
      '1': { id: '1', year: '3000', semester: -2, index: 0, moduleCode: 'GEC1028' },
      '2': { id: '2', year: '2025/2026', semester: 1, index: 1, moduleCode: 'CS1231S' },
      '3': { id: '3', year: '2026/2027', semester: 2, index: 0, moduleCode: 'CS2109S' },
      '4': { id: '4', year: '2027/2028', semester: 1, index: 0, moduleCode: 'CS3230' },
      '5': { id: '5', year: '2028/2029', semester: 1, index: 0, moduleCode: 'CP3107' },
      '6': { id: '6', year: '3000', semester: -2, index: 1, moduleCode: 'CP3880' },
    },
    custom: {},
  });
});

test('uses the chosen start year and preserves manually entered titles and units', () => {
  const data = buildNusModsPlannerExport([
    { code: 'EXCHANGE', semester: 'y4s2', custom: { title: 'Exchange elective', units: 6 } },
  ], 2024);
  assert.equal(data.minYear, '2024/2025');
  assert.equal(data.maxYear, '2027/2028');
  assert.deepEqual(data.modules['0'], { id: '0', year: '2027/2028', semester: 2, index: 0, moduleCode: 'EXCHANGE' });
  assert.deepEqual(data.custom, { EXCHANGE: { title: 'Exchange elective', moduleCredit: 6 } });
});

test('only accepts supported four-digit starting years', () => {
  assert.equal(parseNusModsStartYear('2025'), 2025);
  for (const year of ['', '25', '2025/2026', '202A', '9999']) {
    assert.equal(parseNusModsStartYear(year), null);
  }
});

test('exports both Special Term parts in the correct academic year instead of the backlog', () => {
  const data = buildNusModsPlannerExport([
    { code: 'CS1003', semester: 'y2s3' },
    { code: 'QF1100', semester: 'y2s4' },
    { code: 'QF2104', semester: 'y4s4' },
  ], 2025);
  assert.deepEqual(Object.values(data.modules).map(({ year, semester, index }) => [year, semester, index]), [
    ['2026/2027', 3, 0], ['2026/2027', 4, 0], ['2028/2029', 4, 0],
  ]);
});
