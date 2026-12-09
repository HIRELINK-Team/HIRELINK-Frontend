import { subscribeToAccessTokenChange } from '../api/accessToken';
import { getEmployerStudentDocuments } from '../api/employerStudentDocuments';
import type { EmployerStudentDocumentsResponse } from '../types/employerStudentDocuments';

export type EmployerStudentDocumentsState =
  | { status: 'loading' }
  | { status: 'success'; data: EmployerStudentDocumentsResponse }
  | { status: 'error'; error: unknown };

type CacheEntry = {
  state: EmployerStudentDocumentsState;
  updatedAt: number;
  pending?: Promise<void>;
};

const CACHE_TTL_MS = 60_000;
const EMPTY_STATE: EmployerStudentDocumentsState = { status: 'loading' };
const entries = new Map<number, CacheEntry>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// Do not retain another employer's statuses or let old in-flight requests repopulate them.
subscribeToAccessTokenChange(() => {
  entries.clear();
  notify();
});

export function subscribeToEmployerDocumentStatus(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getEmployerDocumentStatusSnapshot(matchId: number | null) {
  return matchId === null
    ? EMPTY_STATE
    : (entries.get(matchId)?.state ?? EMPTY_STATE);
}

/**
 * Cache document-panel requests, including failures, for viewing and retrying.
 * Lists and profile headers use hirelinkBadgeActive and never load this status.
 */
export function loadEmployerDocumentStatus(matchId: number, force = false) {
  if (!Number.isSafeInteger(matchId) || matchId <= 0) return Promise.resolve();
  const cached = entries.get(matchId);
  if (cached?.pending) return cached.pending;
  if (!force && cached && Date.now() - cached.updatedAt < CACHE_TTL_MS) {
    return Promise.resolve();
  }

  const entry: CacheEntry = { state: EMPTY_STATE, updatedAt: 0 };
  entries.set(matchId, entry);
  entry.pending = Promise.resolve()
    .then(() => getEmployerStudentDocuments(matchId))
    .then(
      (data) => {
        if (entries.get(matchId) !== entry) return;
        entry.state = { status: 'success', data };
      },
      (error: unknown) => {
        if (entries.get(matchId) !== entry) return;
        entry.state = { status: 'error', error };
      },
    )
    .then(() => {
      if (entries.get(matchId) !== entry) return;
      entry.updatedAt = Date.now();
      entry.pending = undefined;
      notify();
    });
  notify();
  return entry.pending;
}
