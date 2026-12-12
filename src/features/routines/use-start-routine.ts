import { router } from 'expo-router';
import { useCallback, useRef } from 'react';

import { useDatabase } from '@/data/provider';
import { appAlert } from '@/ui/app-alert';
import { applyRoutineToActiveSession, type RoutineTemplate } from './routines-data';

/**
 * Starts a brand-new session preloaded with `routine` and opens it.
 *
 * Shared by Explorar and the Hoy start tray. The workout screen has its own
 * path because there the session already exists.
 */
export function useStartRoutine(): (routine: RoutineTemplate) => Promise<void> {
  const { repositories } = useDatabase();
  // State alone only blocks the next render; the ref blocks a second press in the same frame.
  const startingRef = useRef(false);

  return useCallback(
    async (routine: RoutineTemplate) => {
      if (!repositories || startingRef.current) return;
      startingRef.current = true;
      try {
        const session = await repositories.session.startSession();
        const result = await applyRoutineToActiveSession(repositories, routine, session.id);
        router.push(`/workout/${session.id}`);
        if (result.skipped.length > 0) {
          appAlert.alert(
            'Rutina aplicada parcialmente',
            `No están en tu catálogo: ${result.skipped.join(', ')}`,
          );
        }
      } catch {
        appAlert.alert('No se pudo iniciar la rutina', 'Volvé a intentarlo.');
      } finally {
        startingRef.current = false;
      }
    },
    [repositories],
  );
}
