import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { getDatabase, initializeDatabase } from '@/data/client';
import type { BodyWeightRepository } from '@/data/repositories/body-weight.repository';
import { createBodyWeightRepository } from '@/data/repositories/body-weight.repository.impl';
import type { ExerciseRepository } from '@/data/repositories/exercise.repository';
import { createExerciseRepository } from '@/data/repositories/exercise.repository.impl';
import type { PrRepository } from '@/data/repositories/pr.repository';
import { createPrRepository } from '@/data/repositories/pr.repository.impl';
import type { RoutineRepository } from '@/data/repositories/routine.repository';
import { createRoutineRepository } from '@/data/repositories/routine.repository.impl';
import type { SessionRepository } from '@/data/repositories/session.repository';
import { createSessionRepository } from '@/data/repositories/session.repository.impl';
import type { SettingsRepository } from '@/data/repositories/settings.repository';
import { createSettingsRepository } from '@/data/repositories/settings.repository.impl';
import type { WeeklyPlanRepository } from '@/data/repositories/weekly-plan.repository';
import { createWeeklyPlanRepository } from '@/data/repositories/weekly-plan.repository.impl';
import { ABANDONED_SESSION_IDLE_HOURS } from '@/domain/session';

export interface Repositories {
  exercise: ExerciseRepository;
  session: SessionRepository;
  pr: PrRepository;
  settings: SettingsRepository;
  routine: RoutineRepository;
  bodyWeight: BodyWeightRepository;
  weeklyPlan: WeeklyPlanRepository;
}

export type DatabaseStatus = 'loading' | 'ready' | 'error';

interface DatabaseContextValue {
  status: DatabaseStatus;
  error: string | null;
  repositories: Repositories | null;
}

const DatabaseContext = createContext<DatabaseContextValue>({
  status: 'loading',
  error: null,
  repositories: null,
});

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<DatabaseStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [repositories, setRepositories] = useState<Repositories | null>(null);

  useEffect(() => {
    let cancelled = false;

    initializeDatabase()
      .then(async () => {
        if (cancelled) return;
        const { db } = getDatabase();
        const session = createSessionRepository(db);
        // Ghost sessions are closed before the UI can offer to resume one.
        await session.closeAbandonedSessions(ABANDONED_SESSION_IDLE_HOURS);
        if (cancelled) return;
        setRepositories({
          exercise: createExerciseRepository(db),
          session,
          pr: createPrRepository(db),
          settings: createSettingsRepository(db),
          routine: createRoutineRepository(db),
          bodyWeight: createBodyWeightRepository(db),
          weeklyPlan: createWeeklyPlanRepository(db),
        });
        setStatus('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : String(cause));
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({ status, error, repositories }), [status, error, repositories]);

  return <DatabaseContext.Provider value={value}>{children}</DatabaseContext.Provider>;
}

export function useDatabase(): DatabaseContextValue {
  return useContext(DatabaseContext);
}
