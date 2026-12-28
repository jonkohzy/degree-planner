'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { saveJsonFile } from '@/lib/save-json-file';
import { academicYearLabel, buildNusModsPlannerExport, DEFAULT_START_YEAR, parseNusModsStartYear, PLAN_YEARS } from '@/lib/nusmods-export';
import type { PlanItem } from '@/lib/planner';

export function NusModsExportDialog({ items, open, onOpenChange }: {
  items: readonly PlanItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [yearInput, setYearInput] = useState(String(DEFAULT_START_YEAR));
  const startYear = parseNusModsStartYear(yearInput);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle>Export to NUSMods Planner</DialogTitle>
          <DialogDescription>Download your entire plan as a JSON file for NUSMods Planner. Unscheduled modules go into “Plan to Take.”</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          if (startYear === null || !items.length) return;
          saveJsonFile(buildNusModsPlannerExport(items, startYear), 'nusmods-planner.json');
        }}>
          <div className="space-y-2">
            <Label htmlFor="nusmods-start-year">Year 1 start year</Label>
            <Input id="nusmods-start-year" inputMode="numeric" maxLength={4} value={yearInput} onChange={(event) => setYearInput(event.target.value)} aria-describedby="nusmods-export-year-range" />
            <p id="nusmods-export-year-range" className="text-muted-foreground">
              {startYear === null ? 'Enter a four-digit starting year, e.g. 2025.' : `AY${academicYearLabel(startYear)} to AY${academicYearLabel(startYear + PLAN_YEARS - 1)} · ${items.length} ${items.length === 1 ? 'module' : 'modules'}`}
            </p>
          </div>
          <p className="text-muted-foreground">In <a className="underline underline-offset-2" href="https://nusmods.com/planner" target="_blank" rel="noreferrer">NUSMods Planner</a>, choose <strong>Upload</strong> and select the file. Back up any existing NUSMods plan first, since uploading replaces it.</p>
          {!items.length && <p className="text-muted-foreground">Add a module to your degree plan to enable the download.</p>}
          <DialogFooter>
            <Button type="submit" disabled={startYear === null || !items.length}>Download Planner JSON</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
