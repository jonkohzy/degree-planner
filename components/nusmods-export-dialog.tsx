'use client';

import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { SEMESTERS } from '@/lib/curriculum';
import { buildNusModsExport } from '@/lib/nusmods-export';
import type { PlanItem } from '@/lib/planner';

const semesters = SEMESTERS.filter((semester) => semester.key !== 'unscheduled');

export function NusModsExportDialog({ items, open, onOpenChange }: {
  items: readonly PlanItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [selectedSemester, setSelectedSemester] = useState('');
  const options = semesters.map((semester) => ({
    ...semester,
    ...buildNusModsExport(items, semester.key),
  }));
  const selected = options.find((option) => option.key === selectedSemester && option.url)
    ?? options.find((option) => option.url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle>Export to NUSMods</DialogTitle>
          <DialogDescription>Open one planned semester as a shared NUSMods timetable. Only module codes are sent; class slots aren’t exported.</DialogDescription>
        </DialogHeader>
        {selected ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="nusmods-export-semester">Planner semester</Label>
              <NativeSelect id="nusmods-export-semester" value={selected.key} onChange={(event) => setSelectedSemester(event.target.value)} className="w-full [&_select]:w-full">
                {options.map((option) => (
                  <NativeSelectOption key={option.key} value={option.key} disabled={!option.url}>
                    {option.year} · {option.label} ({option.codes.length})
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <p className="break-words rounded-lg border bg-muted/50 px-3 py-2 font-mono">{selected.codes.join(', ')}</p>
              {selected.skipped.length > 0 && <p className="break-words text-muted-foreground">Skipped non-standard codes: {selected.skipped.join(', ')}.</p>}
              <p className="text-muted-foreground">NUSMods uses its current academic year and may omit unavailable modules. Unscheduled modules aren’t included.</p>
              <p className="text-muted-foreground">Opening the preview leaves your saved timetable alone. Choosing <strong>Import</strong> in NUSMods replaces the saved timetable for that semester.</p>
            </div>
            <DialogFooter>
              <a href={selected.url ?? undefined} target="_blank" rel="noreferrer" className={buttonVariants()}>
                Open in NUSMods <span className="sr-only">(new tab)</span>
              </a>
            </DialogFooter>
          </>
        ) : (
          <p className="rounded-lg border bg-muted/50 px-3 py-2 text-muted-foreground">Add or move a module with a valid NUS course code to a semester to export it. Unscheduled modules aren’t included.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
