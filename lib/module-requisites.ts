export type ModuleRequisites = {
  academicYear: string;
  prerequisite: string | null;
  preclusion: string | null;
};

export type RequisiteSection = 'prerequisite' | 'preclusion';
export type RequisiteSectionsOpen = Partial<Record<RequisiteSection, boolean>>;

export function nusModsCourseUrl(code: string): string {
  return `https://nusmods.com/courses/${encodeURIComponent(code.trim().toUpperCase())}`;
}

// Match whole course-code tokens, not substrings (e.g. CS2103 is not CS2103T).
// Keep the NUSMods order and remove repeated mentions of the same course.
export function filterRequisiteCodes(rule: string | null, availableCodes: Iterable<string>): string[] {
  const available = new Set(availableCodes);
  const tokens = rule?.match(/[A-Za-z0-9]+/g) ?? [];
  return [...new Set(tokens.map((token) => token.toUpperCase()).filter((token) => available.has(token)))];
}

// NUSMods includes records for modules that are not currently offered. Search
// the current academic year first, then older catalogues for retired courses.
export function academicYears(date = new Date()): string[] {
  const start = date.getFullYear() - Number(date.getMonth() < 7);
  return Array.from({ length: Math.max(0, start - 2018 + 1) }, (_, i) => {
    const year = start - i;
    return `${year}-${year + 1}`;
  });
}

function formatRule(value: unknown): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string') throw new Error('Unexpected NUSMods requirement format.');

  // Some NUS records concatenate logical operators with surrounding text.
  // Restore spacing without changing conditions, grades or AND/OR grouping.
  return value
    .replace(/([a-zA-Z0-9)])(AND|OR|THEN)(?=\s*(?:\(|must\b|if\b))/g, '$1 $2 ')
    .replace(/\b(AND|OR|THEN)(?=\()/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim() || null;
}

export async function fetchModuleRequisites(
  code: string,
  fetcher: typeof fetch = fetch,
  years = academicYears(),
): Promise<ModuleRequisites | null> {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z0-9]+$/.test(normalized)) return null;

  for (const academicYear of years) {
    const response = await fetcher(
      `https://api.nusmods.com/v2/${academicYear}/modules/${encodeURIComponent(normalized)}.json`,
    );
    if (response.status === 404) continue;
    if (!response.ok) throw new Error(`NUSMods returned ${response.status}.`);

    const raw: unknown = await response.json();
    if (!raw || typeof raw !== 'object') {
      throw new Error('Unexpected NUSMods module response.');
    }
    const data = raw as Record<string, unknown>;
    if (data.moduleCode !== normalized) {
      throw new Error('Unexpected NUSMods module response.');
    }
    return {
      academicYear,
      prerequisite: formatRule(data.prerequisite),
      preclusion: formatRule(data.preclusion),
    };
  }
  return null;
}

// Reuse requests when a card is moved, or the user switches planner views.
// Failed lookups are not cached so the user can retry them.
const cache = new Map<string, Promise<ModuleRequisites | null>>();

export function getModuleRequisites(code: string): Promise<ModuleRequisites | null> {
  const normalized = code.trim().toUpperCase();
  const existing = cache.get(normalized);
  if (existing) return existing;

  const request = fetchModuleRequisites(normalized).catch((error) => {
    cache.delete(normalized);
    throw error;
  });
  cache.set(normalized, request);
  return request;
}
