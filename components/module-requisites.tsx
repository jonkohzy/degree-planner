'use client';

import { useEffect, useState } from 'react';
import { getModuleRequisites, type ModuleRequisites } from '@/lib/module-requisites';

type Result =
  | { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; data: ModuleRequisites };

export function ModuleRequisitesView({ code }: { code: string }) {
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

  return (
    <div className="mt-3 border-t pt-3" aria-label={`${code} prerequisites and preclusions`} aria-busy={result.status === 'loading'}>
      <dl className="space-y-2.5 text-sm leading-5">
        <div>
          <dt className="font-semibold">Prerequisites</dt>
          <dd className="mt-0.5 break-words text-muted-foreground">{value('prerequisite')}</dd>
        </div>
        <div>
          <dt className="font-semibold">Preclusions</dt>
          <dd className="mt-0.5 break-words text-muted-foreground">{value('preclusion')}</dd>
        </div>
      </dl>
      {result.status === 'ready' && (
        <p className="mt-2 text-xs text-muted-foreground">
          <a
            href={`https://nusmods.com/courses/${encodeURIComponent(code)}`}
            target="_blank"
            rel="noreferrer"
            className="font-medium underline decoration-border underline-offset-2 hover:text-primary"
          >NUSMods</a> · AY{result.data.academicYear.replace(/-20/, '/')}
        </p>
      )}
      {result.status === 'error' && (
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
