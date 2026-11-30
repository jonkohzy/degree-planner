'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Course } from '@/lib/curriculum';
import { filterPrecludedCodes, getModuleRequisites, type ModuleRequisites, type RequisiteSection, type RequisiteSectionsOpen } from '@/lib/module-requisites';

type Result =
  | { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; data: ModuleRequisites };

export function ModuleRequisitesView({ code, availableCourses, openSections, onOpenChange }: {
  code: string;
  availableCourses: ReadonlyMap<string, Course>;
  openSections?: RequisiteSectionsOpen;
  onOpenChange: (section: RequisiteSection, open: boolean) => void;
}) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getModuleRequisites(code).then(
      (data) => {
        if (active) setResult(data ? { status: 'ready', data } : { status: 'missing' });
      },
      () => {
        if (active) setResult({ status: 'error' });
      },
    );
    return () => { active = false; };
  }, [code, attempt]);

  const value = (kind: 'prerequisite' | 'preclusion') => {
    if (result.status === 'ready') return result.data[kind] ?? 'None listed';
    if (result.status === 'missing') return 'Not found in NUSMods';
    if (result.status === 'error') return 'Unable to load';
    return 'Loading…';
  };

  const precludedCodes = result.status === 'ready'
    ? filterPrecludedCodes(result.data.preclusion, availableCourses.keys())
    : [];
  const prerequisiteOpen = openSections?.prerequisite === true;
  const preclusionOpen = openSections?.preclusion === true;
  const anyOpen = prerequisiteOpen || preclusionOpen;

  return (
    <div className="mt-3 border-t pt-3" aria-label={`${code} prerequisites and preclusions`} aria-busy={result.status === 'loading'}>
      <div className="space-y-1.5">
        <RequisiteDisclosure label="Prerequisites" courseCode={code} open={prerequisiteOpen} onOpenChange={(open) => onOpenChange('prerequisite', open)}>
          <p className="break-words">{value('prerequisite')}</p>
        </RequisiteDisclosure>
        <RequisiteDisclosure label="Preclusions" courseCode={code} open={preclusionOpen} onOpenChange={(open) => onOpenChange('preclusion', open)} count={result.status === 'ready' ? precludedCodes.length : undefined}>
          {result.status === 'ready' ? (
            precludedCodes.length > 0 ? (
              <ul className="space-y-1.5">
                {precludedCodes.map((precludedCode) => (
                  <li key={precludedCode} className="break-words">
                    <span className="font-mono font-semibold text-primary">{precludedCode}</span>
                    <span className="ml-1.5">{availableCourses.get(precludedCode)?.title}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{result.data.preclusion ? 'No precluded modules in this planner.' : 'None listed'}</p>
            )
          ) : (
            <p>{value('preclusion')}</p>
          )}
          {result.status === 'ready' && result.data.preclusion && (
            <p className="mt-2 text-xs">Only modules in this planner are shown; see NUSMods for full conditions.</p>
          )}
        </RequisiteDisclosure>
      </div>
      {anyOpen && result.status === 'ready' && (
        <p className="mt-2 text-xs text-muted-foreground">
          <a
            href={`https://nusmods.com/courses/${encodeURIComponent(code)}`}
            target="_blank"
            rel="noreferrer"
            className="font-medium underline decoration-border underline-offset-2 hover:text-primary"
          >NUSMods</a> · AY{result.data.academicYear.replace(/-20/, '/')}
        </p>
      )}
      {anyOpen && result.status === 'error' && (
        <button
          type="button"
          className="mt-2 text-sm font-medium text-primary underline underline-offset-2"
          onClick={() => {
            setResult({ status: 'loading' });
            setAttempt((current) => current + 1);
          }}
        >Retry NUSMods lookup</button>
      )}
    </div>
  );
}

function RequisiteDisclosure({ label, courseCode, open, onOpenChange, count, children }: {
  label: string;
  courseCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count?: number;
  children: ReactNode;
}) {
  const contentId = useId();
  return (
    <div className="rounded-lg border bg-muted/30">
      <button
        type="button"
        aria-label={`${label} for ${courseCode}`}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        onClick={() => onOpenChange(!open)}
      >
        <span>{label}{count !== undefined && <span className="ml-1.5 text-xs font-normal text-muted-foreground">({count})</span>}</span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={contentId} hidden={!open} className="border-t px-2.5 py-2 text-sm leading-5 text-muted-foreground">
        {children}
      </div>
    </div>
  );
}
