import axios from 'axios';
import { apiClient } from './client';
import type { EmployerStudentDocumentsResponse } from '../types/employerStudentDocuments';

export type EmployerStudentDocumentKind = 'enrollment' | 'transcript' | 'topik';

export async function getEmployerStudentDocuments(
  matchId: number,
): Promise<EmployerStudentDocumentsResponse> {
  if (!Number.isSafeInteger(matchId) || matchId <= 0) {
    throw new Error('Invalid matchId: expected a positive safe integer');
  }
  const { data } = await apiClient.get<EmployerStudentDocumentsResponse>(
    `/employers/me/matches/${matchId}/student-documents`,
  );
  const kinds = ['registration', 'enrollment', 'transcript', 'topik'];
  if (
    data?.matchId !== matchId ||
    !Number.isSafeInteger(data.totalCount) ||
    data.totalCount < 0 ||
    !Number.isSafeInteger(data.registeredCount) ||
    data.registeredCount < 0 ||
    data.registeredCount > data.totalCount ||
    !Array.isArray(data.documents) ||
    data.documents.length !== kinds.length ||
    new Set(data.documents.map((document) => document?.kind)).size !==
      kinds.length ||
    !data.documents.every(
      (document) =>
        document &&
        kinds.includes(document.kind) &&
        typeof document.registered === 'boolean' &&
        typeof document.originalAvailable === 'boolean' &&
        (document.registeredAt === null ||
          (typeof document.registeredAt === 'string' &&
            !Number.isNaN(Date.parse(document.registeredAt)))) &&
        (document.expiresOn === null ||
          (typeof document.expiresOn === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(document.expiresOn) &&
            !Number.isNaN(Date.parse(document.expiresOn)))),
    )
  ) {
    throw new Error('Invalid employer student documents response');
  }
  return data;
}

export async function getEmployerStudentDocument(
  matchId: number,
  kind: EmployerStudentDocumentKind,
): Promise<Blob> {
  try {
    const { data } = await apiClient.get<Blob>(
      `/employers/me/matches/${encodeURIComponent(String(matchId))}/student-documents/${kind}`,
      { responseType: 'blob' },
    );
    if (
      !(data instanceof Blob) ||
      !data.size ||
      !['application/pdf', 'image/jpeg', 'image/png'].includes(data.type)
    ) {
      throw new Error('서류 원본 파일을 확인할 수 없어요.');
    }
    return data;
  } catch (error: unknown) {
    // Axios also returns JSON error bodies as blobs for this binary endpoint.
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const body = await error.response.data.text();
      try {
        error.response.data = JSON.parse(body);
      } catch {
        // Preserve the original response when the server did not return JSON.
      }
    }
    throw error;
  }
}
