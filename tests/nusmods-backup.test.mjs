import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPlanBackup, readPlanBackup } from '../lib/nusmods-backup.ts';

const fixture = {
  minYear: '2025/2026', maxYear: '2026/2027', iblocs: false, ignorePrereqCheck: true,
  modules: {
    '2': { id: '2', year: '2025/2026', semester: 1, index: 1, moduleCode: 'QF1100' },
    '3': { id: '3', year: '2025/2026', semester: 1, index: 0, moduleCode: 'MA1521' },
    '4': { id: '4', year: '2026/2027', semester: 3, index: 0, moduleCode: 'EX1000' },
    '5': { id: '5', year: '-1', semester: -1, index: 0, moduleCode: 'MA1301' },
    '6': { id: '6', year: '3000', semester: -2, index: 0, moduleCode: 'QF3101' },
    '7': { id: '7', year: '2026/2027', semester: 4, index: 0, placeholderId: 'sample' },
  },
  custom: { EX1000: { title: 'Example course', moduleCredit: 3 } },
};

test('round-trips native years, ordering, exemptions, special terms, placeholders and custom credits', () => {
  const { plan, missingUnits } = readPlanBackup(JSON.stringify(fixture));
  assert.equal(missingUnits, 0);
  assert.deepEqual(plan.items.filter(({ semester }) => semester === 'y1s1').map(({ code }) => code), ['MA1521', 'QF1100']);
  assert.equal(plan.items.find(({ semester }) => semester === 'exemptions').code, 'MA1301');
  assert.equal(plan.items.find(({ code }) => code === 'EX1000').custom.units, 3);
  assert.ok(plan.items.every(({ status }) => status === 'planned'));

  const backup = buildPlanBackup(plan);
  function placements(data) {
    return Object.values(data.modules).map(({ id: _id, ...module }) => JSON.stringify(module)).sort();
  }
  assert.deepEqual(placements(backup), placements(fixture));
  assert.deepEqual(backup.custom, fixture.custom);
  assert.equal(backup.maxYear, fixture.maxYear);
  assert.equal(backup.ignorePrereqCheck, true);
});

test('an extended native backup restores tracker settings and local progress', () => {
  const { plan } = readPlanBackup(JSON.stringify(fixture));
  plan.settings.trackQfMinor = true;
  plan.specialTerms = ['y1s4'];
  const qf = plan.items.find(({ code }) => code === 'QF1100');
  qf.status = 'completed';
  qf.requisitesOpen = { prerequisite: true };
  const backup = buildPlanBackup(plan);
  const restored = readPlanBackup(JSON.stringify(backup)).plan;
  assert.equal(restored.settings.trackQfMinor, true);
  assert.deepEqual(restored.specialTerms, ['y1s4']);
  const course = restored.items.find(({ code }) => code === 'QF1100');
  assert.equal(course.status, 'completed');
  assert.deepEqual(course.requisitesOpen, { prerequisite: true });
  assert.equal(readPlanBackup(JSON.stringify(fixture), restored).plan.items.find(({ code }) => code === 'QF1100').status, 'completed');
});

test('reads older Degree Compass backups and rejects invalid native years without truncation', () => {
  const legacy = { version: 1, settings: {}, items: [{ id: 'a', code: 'QF1100', semester: 'y1s1', status: 'completed' }] };
  assert.equal(readPlanBackup(JSON.stringify(legacy)).plan.items[0].status, 'completed');
  assert.throws(() => readPlanBackup(JSON.stringify({ ...fixture, maxYear: '2030/2031' })), /one to four/);
  assert.throws(() => readPlanBackup(JSON.stringify({ ...fixture, modules: { '0': { id: '0', year: '2025/2026', semester: 5, index: 0, moduleCode: 'QF1100' } } })));
});
