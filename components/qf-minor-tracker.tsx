'use client';

import { CourseSelect } from '@/components/course-select';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { SOURCES } from '@/lib/curriculum';
import type { PlanItem } from '@/lib/planner';
import { evaluateQfMinor, QF_MINOR_UNITS } from '@/lib/qf-minor';

const statusLabels = { completed: 'Completed', planned: 'Planned', backlog: 'In backlog' };

export function QfMinorTracker({ enabled, items, onEnable, onAdd }: {
  enabled: boolean;
  items: PlanItem[];
  onEnable: (enabled: boolean) => void;
  onAdd: (code: string, semester?: string) => void;
}) {
  const progress = enabled ? evaluateQfMinor(items) : null;
  const codes = new Set(items.map(({ code }) => code));
  return (
    <Card className="rounded-2xl" aria-labelledby="qf-minor-heading">
      <CardHeader>
        <CardDescription>Optional · 20 units</CardDescription>
        <CardTitle id="qf-minor-heading" className="font-display text-2xl font-bold">Quantitative Finance minor</CardTitle>
        <CardAction><Switch checked={enabled} onCheckedChange={onEnable} aria-label="Track Quantitative Finance minor" /></CardAction>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-muted-foreground">Track the <a className="underline underline-offset-2" href={SOURCES.qfMinor} target="_blank" rel="noreferrer">NUS QF minor requirements</a> separately from your CS degree. Turning this off does not remove courses.</p>
        {progress && (
          <>
            <div className="space-y-2 rounded-xl border bg-muted/30 p-4">
              <p className="font-semibold">{progress.completed} / {QF_MINOR_UNITS} units completed</p>
              <Progress aria-label="QF minor units completed" value={progress.completed / QF_MINOR_UNITS * 100} />
              <p className="text-sm text-muted-foreground">{progress.planned} / {QF_MINOR_UNITS} units including planned · {QF_MINOR_UNITS - progress.planned} units still to plan</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {progress.slots.map((slot) => (
                <div key={slot.id} className="min-w-0 space-y-2 rounded-xl border p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold">{slot.label}</h3>
                    <Badge variant={slot.completed === 4 ? 'default' : 'outline'}>{slot.completed === 4 ? 'Completed' : slot.planned === 4 ? 'Planned' : `${4 - slot.planned} units to plan`}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{slot.detail}</p>
                  {(slot.matching.length > 0 || slot.backlog.length > 0) && <ul className="space-y-1 text-sm">
                    {slot.matching.map(({ code, status }) => (
                      <li key={code}><span className="font-mono font-semibold">{code}</span> · {statusLabels[status]}</li>
                    ))}
                    {slot.backlog.map((code) => (
                      <li key={code}><span className="font-mono font-semibold">{code}</span> · {statusLabels.backlog}</li>
                    ))}
                  </ul>}
                  {slot.completed < 4 && slot.planned < 4 && <CourseSelect courses={slot.courses} plannedCodes={codes} placeholder="Add a course to the backlog…" ariaLabel={`Add a QF minor course for ${slot.label}`} onSelect={(code) => onAdd(code, 'unscheduled')} />}
                </div>
              ))}
            </div>
            <div className="space-y-2 rounded-xl border p-4">
              <h3 className="font-semibold">Courses that can count toward CS and QF</h3>
              <ul className="grid gap-1.5 text-sm md:grid-cols-2">
                {progress.overlaps.map(({ code, csRequirement, status }) => (
                  <li key={code}><span className="font-mono font-semibold">{code}</span> · {csRequirement}{status ? ` · ${statusLabels[status]}` : ''}</li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">These share one 4-unit QF maths slot; they don’t stack. NUS caps <a className="underline underline-offset-2" href="https://www.nus.edu.sg/registrar/academic-information-policies/undergraduate-students/special-programmes/minor-programmes" target="_blank" rel="noreferrer">double-counting at 8 units</a> across applicable requirements. Unrestricted electives can be used for the minor. Confirm any exemptions or transfers with NUS.</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
