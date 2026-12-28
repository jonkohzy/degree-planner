type PlannedModule = { code: string; semester: string };

export function buildNusModsExport(items: readonly PlannedModule[], semesterKey: string) {
  const semester = /^y[1-4]s([12])$/.exec(semesterKey)?.[1];
  const codes = new Set<string>();
  const skipped = new Set<string>();
  const url = new URL(`https://nusmods.com/timetable/sem-${semester}/share`);

  if (semester) {
    for (const item of items) {
      if (item.semester !== semesterKey) continue;
      const code = item.code.trim().toUpperCase();
      if (/^[A-Z]+\d{4}[A-Z]*$/.test(code)) {
        codes.add(code);
      } else {
        skipped.add(item.code);
      }
    }
  }

  // Empty values add the modules without specifying any lesson groups.
  for (const code of codes) url.searchParams.set(code, '');
  return { codes: [...codes], skipped: [...skipped], url: codes.size ? url.href : null };
}
