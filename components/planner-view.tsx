'use client';

import {
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  Layers3,
  Plus,
  Trash2,
} from 'lucide-react';

import { CourseSelect } from '@/components/course-select';
import { ModuleRequisitesView } from '@/components/module-requisites';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { COURSE_CATALOG, SEMESTERS, SOURCES, TAG_LABELS, type Course, type SemesterSlot } from '@/lib/curriculum';
import { nusModsCourseUrl, type RequisiteSection } from '@/lib/module-requisites';
import { academicYearLabel } from '@/lib/nusmods-export';
import { resolveCourse, type DegreeEvaluation, type PlanItem } from '@/lib/planner';

type PlannerViewProps = {
  items: PlanItem[];
  semesters: readonly SemesterSlot[];
  startYear?: number;
  onSpecialTermChange: (key: string, enabled: boolean) => void;
  evaluation: DegreeEvaluation;
  onAdd: (code: string, semester?: string) => void;
  onRemove: (id: string) => void;
  onToggle: (id: string) => void;
  onMove: (id: string, semester: string) => void;
  onRequisiteOpen: (id: string, section: RequisiteSection, open: boolean) => void;
  onOpenCustom: (semester?: string) => void;
};

export function PlannerView({
  items,
  semesters,
  startYear,
  onSpecialTermChange,
  evaluation,
  onAdd,
  onRemove,
  onToggle,
  onMove,
  onRequisiteOpen,
  onOpenCustom,
}: PlannerViewProps) {
  const plannedCodes = new Set(items.map((item) => item.code));
  const availableCourses = new Map(COURSE_CATALOG.map((course) => [course.code, course]));
  for (const item of items) {
    if (item.custom) availableCourses.set(item.code, item.custom);
  }
  const outsideTimeline = SEMESTERS.filter(({ key }) => key === 'unscheduled' || key === 'exemptions').reverse();
  const timeline = semesters.filter(({ key }) => !outsideTimeline.some((term) => term.key === key));
  const years = [...new Set(timeline.map(({ year }) => year))];
  const blockProps = { items, semesters, plannedCodes, availableCourses, onSpecialTermChange, onAdd, onRemove, onToggle, onMove, onRequisiteOpen, onOpenCustom };

  return (
    <section aria-labelledby="planner-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-bold uppercase tracking-[0.14em] text-accent-foreground">Your timeline</p>
          <h1 id="planner-heading" className="font-display text-3xl font-bold tracking-[-0.035em]">Module planner</h1>
          <p className="mt-2 max-w-2xl text-base leading-7 text-muted-foreground">
            Add a course directly to a semester, then tick it off when completed. Requirement overlaps update everywhere automatically.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Add Special Terms from each Semester 2 card. Browse <a className="underline underline-offset-2 hover:text-primary" href={SOURCES.qfMinor} target="_blank" rel="noreferrer">Quantitative Finance minor requirements</a> or find the courses in the dropdowns.</p>
        </div>
        <Button variant="outline" onClick={() => onOpenCustom()}>
          <Plus data-icon="inline-start" /> Add a course manually
        </Button>
      </div>

      {(evaluation.overlapMessages.length > 0 || evaluation.warnings.length > 0) && (
        <div className="grid gap-3 lg:grid-cols-2">
          {evaluation.overlapMessages.length > 0 && (
            <div className="rounded-2xl border border-amber-300/60 bg-amber-100/65 p-4 text-sm text-amber-950">
              <div className="mb-2 flex items-center gap-2 font-bold"><Layers3 className="size-4" /> Multi-requirement credit</div>
              {evaluation.overlapMessages.map((message) => <p key={message} className="leading-6">{message}</p>)}
            </div>
          )}
          {evaluation.warnings.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950">
              <p className="mb-2 font-bold">Planning checks</p>
              <ul className="space-y-1.5 leading-5">
                {evaluation.warnings.map((warning) => <li key={warning}>• {warning}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="space-y-7">
        {years.map((year, index) => {
          const terms = timeline.filter((term) => term.year === year);
          const specialTerms = terms.filter((term) => term.special);
          const headingId = `planner-year-${index + 1}`;
          return (
            <section key={year} aria-labelledby={headingId} className="space-y-3">
              <h2 id={headingId} className="font-display text-xl font-bold">
                {year}{startYear !== undefined && <span className="ml-2 text-sm font-medium text-muted-foreground">AY {academicYearLabel(startYear + index)}</span>}
              </h2>
              <div className={`grid items-start gap-4 md:grid-cols-2 ${specialTerms.length ? 'lg:grid-cols-3' : ''}`}>
                {terms.filter((term) => !term.special).map((term) => (
                  <SemesterBlock key={term.key} terms={[term]} {...blockProps} />
                ))}
                {specialTerms.length > 0 && <SemesterBlock terms={specialTerms} {...blockProps} />}
              </div>
            </section>
          );
        })}
      </div>

      <section aria-labelledby="outside-timeline-heading" className="space-y-3 border-t pt-6">
        <h2 id="outside-timeline-heading" className="font-display text-xl font-bold">Outside the timeline</h2>
        <div className="grid items-start gap-4 md:grid-cols-2">
          {outsideTimeline.map((term) => <SemesterBlock key={term.key} terms={[term]} {...blockProps} />)}
        </div>
      </section>
    </section>
  );
}

type SemesterContentProps = Omit<PlannerViewProps, 'evaluation' | 'startYear'> & {
  semester: SemesterSlot;
  plannedCodes: Set<string>;
  availableCourses: ReadonlyMap<string, Course>;
  grouped: boolean;
};

function SemesterBlock({ terms, ...props }: Omit<SemesterContentProps, 'semester' | 'grouped'> & { terms: SemesterSlot[] }) {
  const grouped = terms.length > 1;
  return (
    <Card className={`min-w-0 rounded-2xl ${terms[0]?.key === 'unscheduled' ? 'ring-2 ring-accent' : ''}`}>
      {grouped && <CardHeader className="border-b">
        <CardTitle><h3 className="font-display text-lg font-bold">Special Terms</h3></CardTitle>
      </CardHeader>}
      {terms.map((semester) => (
        <SemesterContent key={semester.key} semester={semester} grouped={grouped} {...props}
          items={props.items.filter((item) => item.semester === semester.key)} />
      ))}
    </Card>
  );
}

function SemesterContent({
  semester,
  semesters,
  grouped,
  onSpecialTermChange,
  items,
  plannedCodes,
  availableCourses,
  onAdd,
  onRemove,
  onToggle,
  onMove,
  onRequisiteOpen,
  onOpenCustom,
}: SemesterContentProps) {
  const units = items.reduce((sum, item) => sum + (resolveCourse(item)?.units ?? 0), 0);
  const isBacklog = semester.key === 'unscheduled';
  const isExemptions = semester.key === 'exemptions';
  const addableTerms = semester.label === 'Semester 2'
    ? SEMESTERS.filter((term) => term.special && term.year === semester.year && !semesters.some((visible) => visible.key === term.key))
    : [];
  const Heading = grouped ? 'h4' : 'h3';
  return (
    <div className="space-y-3 [&+&]:border-t [&+&]:pt-4">
      <CardHeader className="border-b">
        <CardTitle>
          <Heading className="flex items-center gap-1.5 font-display text-lg font-bold">
            {isBacklog ? <><Clock3 className="size-4" /> Backlog</> : semester.label}
          </Heading>
        </CardTitle>
        <CardAction><Badge variant="secondary">{isExemptions ? 'No earned units' : `${units} units`}</Badge></CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {items.length === 0 ? (
          <div className="flex min-h-32 flex-1 flex-col items-center justify-center py-5 text-center">
            <Circle className="mb-3 size-7 text-border" strokeWidth={1.5} />
            <p className="text-sm font-semibold">Nothing here yet</p>
            <p className="mt-1 max-w-48 text-sm leading-5 text-muted-foreground">
              {isBacklog ? 'Courses added from Requirements will wait here.' : isExemptions ? 'Exemptions from a NUSMods backup will appear here.' : 'Choose a course below to start this semester.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <ModuleCard key={item.id} item={item} semesters={semesters} availableCourses={availableCourses} onRemove={onRemove} onToggle={onToggle} onMove={onMove} onRequisiteOpen={onRequisiteOpen} />
            ))}
          </div>
        )}

        <div className="mt-auto space-y-2 border-t border-dashed pt-3">
          {isBacklog && <p className="text-sm text-muted-foreground">Move courses into a semester or Special Term to count them toward requirements.</p>}
          {!isExemptions && <CourseSelect
            courses={COURSE_CATALOG}
            plannedCodes={plannedCodes}
            ariaLabel={`Add a course to ${semester.year} ${semester.label}`}
            placeholder="+ Add an approved course…"
            onSelect={(code) => onAdd(code, semester.key)}
          />}
          {!isExemptions && <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={() => onOpenCustom(semester.key)}>
            <Plus data-icon="inline-start" /> Other / approved course
          </Button>}
          {isExemptions && <p className="text-sm text-muted-foreground">Exemptions are included in NUSMods backups and contribute zero earned units in this planner.</p>}
          {addableTerms.map((term) => (
            <Button key={term.key} variant="outline" size="sm" className="w-full" aria-label={`Add ${term.year} ${term.label}`} onClick={() => onSpecialTermChange(term.key, true)}>
              <Plus data-icon="inline-start" /> Add {term.label}
            </Button>
          ))}
          {semester.special && !items.length && (
            <Button variant="ghost" size="sm" className="w-full text-muted-foreground" aria-label={`Hide ${semester.year} ${semester.label}`} onClick={() => onSpecialTermChange(semester.key, false)}>
              Hide empty Special Term
            </Button>
          )}
        </div>
      </CardContent>
    </div>
  );
}

function ModuleCard({
  item,
  semesters,
  availableCourses,
  onRemove,
  onToggle,
  onMove,
  onRequisiteOpen,
}: {
  item: PlanItem;
  semesters: readonly SemesterSlot[];
  availableCourses: ReadonlyMap<string, Course>;
  onRemove: (id: string) => void;
  onToggle: (id: string) => void;
  onMove: (id: string, semester: string) => void;
  onRequisiteOpen: (id: string, section: RequisiteSection, open: boolean) => void;
}) {
  const course = resolveCourse(item);
  if (!course) return null;
  const canComplete = item.semester !== 'exemptions' && !item.nusModsPlaceholderId;
  const visibleTags = course.tags.filter((tag) => !['breadth'].includes(tag)).slice(0, 3);
  const hasOverlap = course.tags.filter((tag) => ['ge-singapore', 'ge-culture', 'ge-community', 'id', 'industry'].includes(tag)).length > 1;
  return (
    <article className={`rounded-xl border bg-background p-3 shadow-sm transition ${hasOverlap ? 'border-amber-300 shadow-amber-900/5' : 'border-border'}`}>
      <div className="flex items-start gap-2.5">
        {canComplete && <Button
          aria-label={item.status === 'completed' ? `Mark ${course.code} as planned` : `Mark ${course.code} completed`}
          title={item.status === 'completed' ? 'Completed' : 'Mark completed'}
          variant="ghost"
          size="icon-sm"
          className={item.status === 'completed' ? 'mt-0.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : 'mt-0.5 text-muted-foreground'}
          onClick={() => onToggle(item.id)}
        >
          {item.status === 'completed' ? <Check className="size-4" /> : <Circle className="size-4" />}
        </Button>}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              {item.nusModsPlaceholderId ? <p className="font-semibold text-primary">{course.code}</p> : <a
                href={nusModsCourseUrl(course.code)}
                target="_blank"
                rel="noreferrer"
                aria-label={`${course.code} on NUSMods (opens in a new tab)`}
                className="break-all rounded-sm font-mono text-base font-bold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {course.code}
              </a>}
              <p className="mt-0.5 text-sm leading-5 text-muted-foreground">{course.title}</p>
            </div>
            {!item.nusModsPlaceholderId && <span className="shrink-0 text-xs font-bold text-muted-foreground">{item.semester === 'exemptions' ? 'Exempt' : `${course.units}u`}</span>}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <Badge key={tag} variant="outline" className="h-5 max-w-full text-xs">{TAG_LABELS[tag]}</Badge>
            ))}
            {course.qfMinor && <Badge variant="outline" className="h-5 text-xs">QF minor option</Badge>}
            {course.tags.length > visibleTags.length + Number(course.tags.includes('breadth')) && (
              <Badge variant="secondary" className="h-5 text-xs">+{course.tags.length - visibleTags.length - Number(course.tags.includes('breadth'))}</Badge>
            )}
          </div>
        </div>
      </div>
      {!item.nusModsPlaceholderId && <ModuleRequisitesView
        key={course.code}
        code={course.code}
        availableCourses={availableCourses}
        openSections={item.requisitesOpen}
        onOpenChange={(section, open) => onRequisiteOpen(item.id, section, open)}
      />}
      <div className="mt-3 flex items-center gap-2">
        <NativeSelect
          aria-label={`Move ${course.code} to another semester`}
          size="sm"
          value={item.semester}
          className="min-w-0 flex-1 [&_select]:w-full [&_select]:text-sm"
          onChange={(event) => onMove(item.id, event.target.value)}
        >
          {semesters.map((semester) => (
            <NativeSelectOption key={semester.key} value={semester.key}>{semester.year} · {semester.label}</NativeSelectOption>
          ))}
        </NativeSelect>
        <Button aria-label={`Remove ${course.code}`} title="Remove course" variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" onClick={() => onRemove(item.id)}>
          <Trash2 className="size-3.5" />
        </Button>
      </div>
      {canComplete && item.status === 'completed' && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <CheckCircle2 className="size-3" /> Completed
        </p>
      )}
    </article>
  );
}
