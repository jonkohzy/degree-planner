type PlannedModule = {
  code: string;
  semester: string;
  custom?: { title: string; units: number };
};

export const DEFAULT_START_YEAR = 2025;
export const PLAN_YEARS = 4;

export function parseNusModsStartYear(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  return year >= 1900 && year <= 9999 - PLAN_YEARS ? year : null;
}

export function academicYearLabel(year: number) {
  return `${year}/${year + 1}`;
}

export function buildNusModsPlannerExport(items: readonly PlannedModule[], startYear: number) {
  const nextIndex = new Map<string, number>();

  const modules = Object.fromEntries(items.map((item, position) => {
    // NUSMods uses semester 3 and 4 for Special Term Parts 1 and 2.
    const term = /^y([1-4])s([1-4])$/.exec(item.semester);
    // The NUSMods “Plan to Take” column is outside the regular academic years.
    const year = term ? academicYearLabel(startYear + Number(term[1]) - 1) : '3000';
    const semester = term ? Number(term[2]) : -2;
    const bucket = `${year}:${semester}`;
    const index = nextIndex.get(bucket) ?? 0;
    nextIndex.set(bucket, index + 1);
    const id = String(position);
    return [id, { id, year, semester, index, moduleCode: item.code }];
  }));

  const custom = Object.fromEntries(items.flatMap((item) => item.custom
    ? [[item.code, { title: item.custom.title, moduleCredit: item.custom.units }]]
    : []));

  return {
    minYear: academicYearLabel(startYear),
    maxYear: academicYearLabel(startYear + PLAN_YEARS - 1),
    iblocs: false,
    ignorePrereqCheck: false,
    modules,
    custom,
  };
}
