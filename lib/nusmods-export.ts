type PlannedModule = {
  code: string;
  semester: string;
  custom?: { title: string; units: number };
  nusModsPlaceholderId?: string;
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

export function buildNusModsPlannerExport(items: readonly PlannedModule[], startYear: number, options?: {
  years: number; iblocs: boolean; ignorePrereqCheck: boolean;
  custom?: Record<string, { title?: string | null; moduleCredit: number }>;
}) {
  const nextIndex = new Map<string, number>();
  let years = options?.years ?? PLAN_YEARS;

  const modules = Object.fromEntries(items.map((item, position) => {
    // NUSMods uses semester 3 and 4 for Special Term Parts 1 and 2.
    const term = /^y([1-4])s([1-4])$/.exec(item.semester);
    // The NUSMods “Plan to Take” column is outside the regular academic years.
    const exempt = item.semester === 'exemptions';
    if (term) years = Math.max(years, Number(term[1]));
    const year = term ? academicYearLabel(startYear + Number(term[1]) - 1) : exempt ? '-1' : '3000';
    const semester = term ? Number(term[2]) : exempt ? -1 : -2;
    const bucket = `${year}:${semester}`;
    const index = nextIndex.get(bucket) ?? 0;
    nextIndex.set(bucket, index + 1);
    const id = String(position);
    return [id, { id, year, semester, index, ...(item.nusModsPlaceholderId ? { placeholderId: item.nusModsPlaceholderId } : { moduleCode: item.code }) }];
  }));

  const custom = { ...options?.custom, ...Object.fromEntries(items.flatMap((item) => item.custom && !item.nusModsPlaceholderId && item.custom.units > 0
    ? [[item.code, { title: item.custom.title, moduleCredit: item.custom.units }]]
    : [])) };

  return {
    minYear: academicYearLabel(startYear),
    maxYear: academicYearLabel(startYear + years - 1),
    iblocs: options?.iblocs ?? false,
    ignorePrereqCheck: options?.ignorePrereqCheck ?? false,
    modules,
    custom,
  };
}
