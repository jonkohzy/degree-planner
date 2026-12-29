import { COURSE_BY_CODE, FOCUS_AREAS, SEMESTERS, TAG_LABELS, type Course, type FocusArea, type RequirementTag } from './curriculum.ts';
import { academicYearLabel, buildNusModsPlannerExport, DEFAULT_START_YEAR, parseNusModsStartYear, PLAN_YEARS } from './nusmods-export.ts';
import type { PlanItem, PlannerSettings, StoredPlan } from './planner.ts';

type JsonObject = Record<string, unknown>;
const isObject = (value: unknown): value is JsonObject => value !== null && typeof value === 'object' && !Array.isArray(value);
const termOrder = new Map(SEMESTERS.map(({ key }, index) => [key, index]));
const badFile = () => new Error('Choose a valid NUSMods Planner or Degree Compass backup JSON file.');

function readYear(value: unknown) {
  const year = typeof value === 'string' ? parseNusModsStartYear(value.slice(0, 4)) : null;
  if (year === null || value !== academicYearLabel(year)) throw badFile();
  return year;
}

function readSettings(value: unknown): PlannerSettings {
  const config = isObject(value) ? value : {};
  return {
    dissertationReplacesIndustry: config.dissertationReplacesIndustry === true,
    aimingHighestDistinction: config.aimingHighestDistinction === true,
    trackQfMinor: config.trackQfMinor === true,
  };
}

function readSpecialTerms(value: unknown): string[] {
  return Array.isArray(value) ? SEMESTERS.filter(({ key, special }) => special && value.includes(key)).map(({ key }) => key) : [];
}

function readItemMetadata(data: JsonObject) {
  const open = isObject(data.requisitesOpen) ? data.requisitesOpen : undefined;
  return {
    status: data.status === 'completed' ? 'completed' as const : 'planned' as const,
    ...(open ? { requisitesOpen: {
      ...(typeof open.prerequisite === 'boolean' ? { prerequisite: open.prerequisite } : {}),
      ...(typeof open.preclusion === 'boolean' ? { preclusion: open.preclusion } : {}),
    } } : {}),
  };
}

function readCustomCourse(value: unknown, code: string): Course | undefined {
  if (!isObject(value) || typeof value.title !== 'string' || typeof value.units !== 'number' || !Number.isFinite(value.units) || value.units < 0 || !Array.isArray(value.tags)) return;
  const tags = value.tags.filter((tag): tag is RequirementTag => typeof tag === 'string' && Object.hasOwn(TAG_LABELS, tag));
  const focus = (list: unknown) => Array.isArray(list) ? list.filter((area): area is FocusArea => FOCUS_AREAS.includes(area)) : undefined;
  const requirementUnits = isObject(value.requirementUnits) ? Object.fromEntries(Object.entries(value.requirementUnits).filter(([tag, units]) => Object.hasOwn(TAG_LABELS, tag) && typeof units === 'number' && Number.isFinite(units) && units >= 0)) : undefined;
  return {
    code, title: value.title, units: value.units, tags, group: typeof value.group === 'string' ? value.group : 'Custom course',
    ...(requirementUnits ? { requirementUnits } : {}),
    ...(Array.isArray(value.focusPrimary) ? { focusPrimary: focus(value.focusPrimary) } : {}),
    ...(Array.isArray(value.focusElective) ? { focusElective: focus(value.focusElective) } : {}),
    ...(typeof value.note === 'string' ? { note: value.note } : {}),
    ...(value.qfMinor === true ? { qfMinor: true } : {}),
  };
}

export function buildPlanBackup(plan: StoredPlan, startYear = plan.nusMods?.startYear ?? DEFAULT_START_YEAR) {
  return {
    ...buildNusModsPlannerExport(plan.items, startYear, plan.nusMods),
    // The NUSMods importer strips unrecognised top-level keys. This extension
    // lets Degree Compass restore data the native NUSMods format can't express.
    degreeCompass: {
      version: 1,
      settings: plan.settings,
      specialTerms: plan.specialTerms ?? [],
      items: Object.fromEntries(plan.items.map((item, index) => [index, {
        status: item.status,
        requisitesOpen: item.requisitesOpen,
        custom: item.custom,
      }])),
    },
  };
}

export function readPlanBackup(raw: string, current?: StoredPlan): { plan: StoredPlan; missingUnits: number; format: 'legacy' | 'nusmods' } {
  const data: unknown = JSON.parse(raw);
  if (!isObject(data)) throw badFile();
  if (data.version === 1 && Array.isArray(data.items) && isObject(data.settings)) {
    const items = data.items.map((item: unknown, position): PlanItem => {
      if (!isObject(item) || typeof item.code !== 'string' || !item.code.trim() || typeof item.semester !== 'string' || !termOrder.has(item.semester)) throw badFile();
      return { id: `import-${position}`, code: item.code, semester: item.semester, ...readItemMetadata(item), custom: readCustomCourse(item.custom, item.code) };
    });
    return { plan: { version: 1, items, settings: readSettings(data.settings), specialTerms: readSpecialTerms(data.specialTerms) }, missingUnits: 0, format: 'legacy' };
  }

  if (!isObject(data.modules) || !isObject(data.custom) || typeof data.iblocs !== 'boolean' || (data.ignorePrereqCheck !== undefined && typeof data.ignorePrereqCheck !== 'boolean')) throw badFile();
  const startYear = readYear(data.minYear);
  const years = readYear(data.maxYear) - startYear + 1;
  if (years < 1 || years > PLAN_YEARS) throw new Error('Degree Compass can import plans spanning one to four academic years.');

  const custom = Object.fromEntries(Object.entries(data.custom).map(([code, value]) => {
    if (!isObject(value) || typeof value.moduleCredit !== 'number' || !Number.isFinite(value.moduleCredit) || value.moduleCredit < 0 || (value.title != null && typeof value.title !== 'string')) throw badFile();
    return [code.trim().toUpperCase(), { title: value.title as string | null | undefined, moduleCredit: value.moduleCredit }];
  }));
  const extension = isObject(data.degreeCompass) && data.degreeCompass.version === 1 ? data.degreeCompass : undefined;
  const itemMetadata = isObject(extension?.items) ? extension.items : {};
  const existing = new Map(current?.items.filter((item) => !item.nusModsPlaceholderId).map((item) => [item.code, item]));
  let missingUnits = 0;

  const rows = Object.entries(data.modules).map(([key, value], position) => {
    if (!isObject(value) || typeof value.id !== 'string' || !Number.isSafeInteger(value.index) || Number(value.index) < 0 || !Number.isInteger(value.semester)) throw badFile();
    const codeValue = typeof value.moduleCode === 'string' ? value.moduleCode.trim().toUpperCase() : '';
    const placeholder = typeof value.placeholderId === 'string' && value.placeholderId.trim() ? value.placeholderId : undefined;
    if (!codeValue && !placeholder) throw badFile();

    let semester: string;
    if (value.year === '3000' && value.semester === -2) semester = 'unscheduled';
    else if (value.year === '-1' && value.semester === -1) semester = 'exemptions';
    else {
      const year = readYear(value.year) - startYear + 1;
      const term = Number(value.semester);
      if (year < 1 || year > years || term < 1 || term > 4) throw badFile();
      semester = `y${year}s${term}`;
    }

    const placeholderId = !codeValue ? placeholder : undefined;
    const code = codeValue || `Placeholder · ${placeholderId}`;
    const fromCatalog = COURSE_BY_CODE.get(code);
    const customInfo = Object.hasOwn(custom, code) ? custom[code] : undefined;
    const metadata = Object.hasOwn(itemMetadata, key) ? itemMetadata[key] : undefined;
    const previous = existing.get(code);
    existing.delete(code);
    const saved = isObject(metadata) ? metadata : !extension && previous ? previous : undefined;
    const savedCustom = readCustomCourse(saved?.custom, code);
    let course = savedCustom;
    if (customInfo || !fromCatalog) {
      const base = savedCustom ?? fromCatalog;
      const units = customInfo?.moduleCredit ?? base?.units ?? 0;
      if (!placeholderId && !base && !customInfo && semester !== 'exemptions') missingUnits++;
      course = {
        ...base, code, title: customInfo?.title || base?.title || (placeholderId ? 'NUSMods placeholder' : 'Imported NUSMods course'),
        units, tags: base?.tags ?? (units > 0 ? ['ue'] : []), group: base?.group ?? 'Imported from NUSMods',
      };
    }
    return {
      index: Number(value.index),
      item: {
        id: `import-${position}`, code, semester,
        ...readItemMetadata(saved ?? {}),
        ...(course ? { custom: course } : {}),
        ...(placeholderId ? { nusModsPlaceholderId: placeholderId } : {}),
      } satisfies PlanItem,
    };
  });
  const items = rows.sort((a, b) => termOrder.get(a.item.semester)! - termOrder.get(b.item.semester)! || a.index - b.index).map(({ item }) => item);
  return {
    plan: {
      version: 1, items, settings: readSettings(extension?.settings ?? current?.settings),
      specialTerms: readSpecialTerms(extension?.specialTerms ?? current?.specialTerms),
      nusMods: { startYear, years, iblocs: data.iblocs, ignorePrereqCheck: data.ignorePrereqCheck === true, custom },
    },
    format: 'nusmods', missingUnits,
  };
}
