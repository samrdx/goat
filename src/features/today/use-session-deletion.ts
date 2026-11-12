import { useCallback, useState } from 'react';

import type { SessionRepository } from '@/data/repositories/session.repository';
import type { WorkoutSession } from '@/domain/types';
import { appAlert } from '@/ui/app-alert';

/**
 * The delete flow shared by every list that shows open sessions: pick a row,
 * confirm in the sheet, delete by id, then let the screen reload its lists.
 */
export function useSessionDeletion(
  sessionRepository: SessionRepository | undefined,
  onDeleted: () => void,
) {
  const [pending, setPending] = useState<WorkoutSession | null>(null);

  const cancel = useCallback(() => setPending(null), []);

  const confirm = useCallback(async () => {
    const target = pending;
    setPending(null);
    if (!target || !sessionRepository) return;
    try {
      await sessionRepository.deleteSession(target.id);
    } catch {
      // The reload below shows what actually survived.
      appAlert.alert('No se pudo eliminar el entrenamiento', 'Volvé a intentarlo.');
    }
    onDeleted();
  }, [pending, sessionRepository, onDeleted]);

  return { pending, request: setPending, cancel, confirm };
}
