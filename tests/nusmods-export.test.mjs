import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNusModsExport } from '../lib/nusmods-export.ts';

test('exports only the chosen planner semester to the corresponding NUSMods term', () => {
  const result = buildNusModsExport([
    { code: 'CS1101S', semester: 'y1s1' },
    { code: 'MA2001', semester: 'y2s2' },
    { code: ' cs2040s ', semester: 'y2s2' },
    { code: 'CS2040S', semester: 'y2s2' },
    { code: 'CS2100', semester: 'unscheduled' },
    { code: 'EXCHANGE & TEST', semester: 'y2s2' },
  ], 'y2s2');

  assert.deepEqual(result, {
    codes: ['MA2001', 'CS2040S'],
    skipped: ['EXCHANGE & TEST'],
    url: 'https://nusmods.com/timetable/sem-2/share?MA2001=&CS2040S=',
  });
});

test('does not generate links for unscheduled, invalid, or empty semesters', () => {
  const items = [{ code: 'CS2100', semester: 'unscheduled' }];
  for (const semester of ['unscheduled', 'y5s1', 'y1s1']) {
    assert.equal(buildNusModsExport(items, semester).url, null);
  }
});

test('does not let a custom course code add query parameters', () => {
  const result = buildNusModsExport([{ code: 'CS2100&hidden=CS2100', semester: 'y1s1' }], 'y1s1');
  assert.equal(result.url, null);
  assert.deepEqual(result.skipped, ['CS2100&hidden=CS2100']);
});
