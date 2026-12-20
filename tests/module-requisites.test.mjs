import assert from 'node:assert/strict';
import { test } from 'node:test';

import { academicYears, fetchModuleRequisites, filterRequisiteCodes, nusModsCourseUrl } from '../lib/module-requisites.ts';

const years = ['2026-2027', '2025-2026'];
const json = (data) => new Response(JSON.stringify(data));

test('links each code to its own NUSMods course page, escaping path characters', () => {
  assert.equal(nusModsCourseUrl('CS3230'), 'https://nusmods.com/courses/CS3230');
  assert.equal(nusModsCourseUrl(' cde2501 '), 'https://nusmods.com/courses/CDE2501');
  assert.equal(nusModsCourseUrl('CS1234?A/B'), 'https://nusmods.com/courses/CS1234%3FA%2FB');
});

test('uses the current academic year and checks older academic years', () => {
  assert.equal(academicYears(new Date(2026, 10, 30))[0], '2026-2027');
  assert.equal(academicYears(new Date(2026, 5, 1))[0], '2025-2026');
  assert.ok(academicYears(new Date(2026, 10, 30)).includes('2022-2023'));
});

test('preserves prerequisites, alternatives, grades, and preclusions', async () => {
  const fetched = await fetchModuleRequisites(' cs3230 ', async (url) => {
    assert.equal(url, 'https://api.nusmods.com/v2/2026-2027/modules/CS3230.json');
    return json({
      moduleCode: 'CS3230',
      prerequisite: 'If undertaking an Undergraduate DegreeTHEN( must have completed CS2040S at a grade of at least DANDmust have completed 1 of CS1231/CS1231S at a grade of at least D)',
      preclusion: 'Must not have completed CS3230X',
    });
  }, years);
  assert.deepEqual(fetched, {
    academicYear: '2026-2027',
    prerequisite: 'If undertaking an Undergraduate Degree THEN ( must have completed CS2040S at a grade of at least D AND must have completed 1 of CS1231/CS1231S at a grade of at least D)',
    preclusion: 'Must not have completed CS3230X',
  });
});

test('uses older data when a module is missing from the current catalogue', async () => {
  const requests = [];
  const fetched = await fetchModuleRequisites('CS3218', async (url) => {
    requests.push(url);
    if (requests.length === 1) return new Response(null, { status: 404 });
    return json({ moduleCode: 'CS3218', prerequisite: 'MA1521' });
  }, years);
  assert.equal(requests.length, 2);
  assert.deepEqual(fetched, { academicYear: '2025-2026', prerequisite: 'MA1521', preclusion: null });
});

test('distinguishes a valid module with no listed requirements from a missing module', async () => {
  assert.deepEqual(await fetchModuleRequisites('GEC1000', async () => json({ moduleCode: 'GEC1000' }), years), {
    academicYear: '2026-2027', prerequisite: null, preclusion: null,
  });
  assert.equal(await fetchModuleRequisites('ZZZZ9999', async () => new Response(null, { status: 404 }), years), null);
});

test('does not treat server errors or invalid module responses as no requirements', async () => {
  await assert.rejects(fetchModuleRequisites('CS3230', async () => new Response(null, { status: 503 }), years));
  await assert.rejects(fetchModuleRequisites('CS3230', async () => json({ moduleCode: 'OTHER' }), years));
});

test('filters preclusions to individual catalogue codes, without partial matches or duplicates', () => {
  const available = ['CS2103', 'CS2103T', 'CS2113T', 'EG2501', 'CUSTOM1000'];
  const rule = 'Must not have completed CS2103T/CS2113T/CS9999, CS2103DE or EG2501. Also cs2103t and CUSTOM1000.';
  assert.deepEqual(filterRequisiteCodes(rule, available), ['CS2103T', 'CS2113T', 'EG2501', 'CUSTOM1000']);
  assert.deepEqual(filterRequisiteCodes('CS2103DE', available), []);
  assert.deepEqual(filterRequisiteCodes(null, available), []);
});

test('filters prerequisite alternatives to modules available in the planner', () => {
  const rule = 'Must have completed 1 of CS2040/CS2040C/CS2040S at a grade of at least D AND 1 of CS1231/CS1231S/MA1100.';
  assert.deepEqual(filterRequisiteCodes(rule, ['CS2040S', 'CS1231S']), ['CS2040S', 'CS1231S']);
  assert.deepEqual(filterRequisiteCodes('Must have completed 60 units.', ['CS2040S']), []);
});
