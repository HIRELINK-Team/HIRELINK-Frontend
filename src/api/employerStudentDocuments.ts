import axios from 'axios';
import { apiClient } from './client';

export type EmployerStudentDocumentKind = 'enrollment' | 'transcript' | 'topik';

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
