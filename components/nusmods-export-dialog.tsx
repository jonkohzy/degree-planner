'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { saveJsonFile } from '@/lib/save-json-file';
import { buildPlanBackup } from '@/lib/nusmods-backup';
import { DEFAULT_START_YEAR, parseNusModsStartYear } from '@/lib/nusmods-export';
import type { StoredPlan } from '@/lib/planner';

export function NusModsExportDialog({ plan, open, onOpenChange }: {
  plan: StoredPlan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [yearInput, setYearInput] = useState(String(plan.nusMods?.startYear ?? DEFAULT_START_YEAR));
  const startYear = parseNusModsStartYear(yearInput);
  const backup = startYear === null || !open ? null : buildPlanBackup(plan, startYear);
  const count = plan.items.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle>Export plan</DialogTitle>
          <DialogDescription>Download one JSON backup that works with Degree Compass and NUSMods Planner.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          if (!backup) return;
          saveJsonFile(backup, 'nusmods-planner.json');
        }}>
          <div className="space-y-2">
            <Label htmlFor="nusmods-start-year">Year 1 start year</Label>
            <Input id="nusmods-start-year" inputMode="numeric" maxLength={4} value={yearInput} onChange={(event) => setYearInput(event.target.value)} aria-describedby="nusmods-export-year-range" />
            <p id="nusmods-export-year-range" className="text-muted-foreground">
              {backup ? `AY${backup.minYear} to AY${backup.maxYear} · ${count} ${count === 1 ? 'module' : 'modules'}` : 'Enter a four-digit starting year, e.g. 2025.'}
            </p>
          </div>
          <p className="text-muted-foreground">In <a className="underline underline-offset-2" href="https://nusmods.com/planner" target="_blank" rel="noreferrer">NUSMods Planner</a>, choose <strong>Upload</strong> and select the file. Back up any existing NUSMods plan first, since uploading replaces it.</p>
          <p className="text-muted-foreground">Completion marks and Degree Compass settings restore from this file here. NUSMods ignores them when importing.</p>
          <DialogFooter>
            <Button type="submit" disabled={!backup}>Download Planner JSON</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
