import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { IS_DEMO_MODE } from '../config/demoMode';
import {
  getEmployerDocumentStatusSnapshot,
  loadEmployerDocumentStatus,
  subscribeToEmployerDocumentStatus,
} from '../utils/employerStudentDocumentsStatus';
import { hasTemporaryHirelinkBadge } from '../utils/temporaryEmployerStudentBadge';

/** Null means masked, not yet matched, or otherwise not eligible for this lookup. */
export function useEmployerStudentDocumentsStatus(matchId: number | null) {
  const activeMatchId =
    !IS_DEMO_MODE &&
    matchId !== null &&
    Number.isSafeInteger(matchId) &&
    matchId > 0
      ? matchId
      : null;
  const getSnapshot = useCallback(
    () => getEmployerDocumentStatusSnapshot(activeMatchId),
    [activeMatchId],
  );
  const state = useSyncExternalStore(
    subscribeToEmployerDocumentStatus,
    getSnapshot,
    getSnapshot,
  );

  useEffect(() => {
    if (activeMatchId !== null) void loadEmployerDocumentStatus(activeMatchId);
  }, [activeMatchId]);

  const reload = useCallback(() => {
    if (activeMatchId !== null)
      void loadEmployerDocumentStatus(activeMatchId, true);
  }, [activeMatchId]);

  return {
    state,
    reload,
    hasTemporaryHirelinkBadge:
      state.status === 'success' && hasTemporaryHirelinkBadge(state.data),
  };
}
