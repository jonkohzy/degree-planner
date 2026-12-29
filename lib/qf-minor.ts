import { COURSE_BY_CODE, COURSE_CATALOG } from './curriculum.ts';
import { isScheduledCourse, type PlanItem } from './planner.ts';

const upperOptions = new Set(['QF3103', 'ST3131', 'EC3303', 'FIN3702', 'FIN3702A', 'FIN3702B', 'FIN3702C', 'FIN3702D', 'FIN3716']);
const mathOptions = new Set(['MA2301', 'MA1312', 'MA2001', 'MA2002', 'MA2104', 'MA2213', 'MA2216', 'MA2116', 'MA2116T', 'ST2131', 'MA2311', 'DSA2102', 'QF2103', 'ST2334']);
const isMathOption = (code: string) => /^MA15\d{2}[A-Z]*$/.test(code) || mathOptions.has(code);

export const QF_MINOR_UNITS = 20;
export const QF_CS_OVERLAPS = {
  MA1521: 'CS Calculus',
  MA1522: 'CS Linear Algebra (alternative to MA2001)',
  MA2001: 'CS Linear Algebra (alternative to MA1522)',
  ST2334: 'CS Probability & Statistics',
} as const;

const requirements = [
  { id: 'intro', label: 'Introduction to Quantitative Finance', detail: 'Pass QF1100.', matches: (code: string) => code === 'QF1100' },
  { id: 'maths', label: 'Mathematics option', detail: 'Earn 4 units from one or two approved courses. MA2301 is a historical alternative and is no longer offered.', matches: isMathOption },
  { id: 'fundamentals', label: 'Fundamentals of Quantitative Finance', detail: 'Pass QF2104.', matches: (code: string) => code === 'QF2104' },
  { id: 'risk', label: 'Investment Instruments and Risk Management', detail: 'Pass QF3101.', matches: (code: string) => code === 'QF3101' },
  { id: 'elective', label: 'Level-3000 elective', detail: 'Pass one approved elective.', matches: (code: string) => upperOptions.has(code) },
];

export function evaluateQfMinor(items: readonly PlanItem[]) {
  const modules = new Map<string, PlanItem>();
  const backlog = new Set<string>();
  for (const item of items) {
    if (item.semester === 'unscheduled' && !item.nusModsPlaceholderId) backlog.add(item.code);
    if (!isScheduledCourse(item)) continue;
    if (modules.get(item.code)?.status !== 'completed') modules.set(item.code, item);
  }
  const unscheduled = [...backlog].filter((code) => !modules.has(code));
  const slots = requirements.map(({ id, label, detail, matches }) => {
    const matching = [...modules.values()].filter(({ code }) => matches(code));
    const credits = (pool: PlanItem[]) => {
      if (id !== 'maths' || pool.some(({ code }) => code === 'MA2301')) return pool.length ? 4 : 0;
      return Math.min(4, pool.map(({ code, custom }) => COURSE_BY_CODE.get(code)?.units ?? custom?.units ?? 0)
        .sort((a, b) => b - a).slice(0, 2).reduce((sum, value) => sum + value, 0));
    };
    return {
      id, label, detail, matching, backlog: unscheduled.filter(matches), courses: COURSE_CATALOG.filter(({ code }) => matches(code)),
      completed: credits(matching.filter(({ status }) => status === 'completed')),
      planned: credits(matching),
    };
  });
  return {
    slots,
    completed: slots.reduce((sum, slot) => sum + slot.completed, 0),
    planned: slots.reduce((sum, slot) => sum + slot.planned, 0),
    overlaps: Object.entries(QF_CS_OVERLAPS).map(([code, csRequirement]) => ({
      code, csRequirement, status: modules.get(code)?.status ?? (backlog.has(code) ? 'backlog' as const : undefined),
    })),
  };
}
