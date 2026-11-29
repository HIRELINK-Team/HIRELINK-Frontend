import { apiClient } from '../client';

export type AcademicKind = 'transcript' | 'topik';
export type AcademicDocument = {
  documentType?: 'TRANSCRIPT' | 'TOPIK';
  draftId?: string | null;
  registeredAt?: string | null;
  extracted?: {
    academicYear?: number | null;
    semester?: 'FIRST' | 'SUMMER' | 'SECOND' | 'WINTER' | null;
    averageGpa?: number | null;
    topikLevel?: number | null;
  };
};
export async function getAcademicDocument(
  kind: AcademicKind,
): Promise<AcademicDocument> {
  const { data } = await apiClient.get<AcademicDocument>(
    `/students/me/documents/${kind}`,
  );
  const extracted = data?.extracted;
  if (
    !data ||
    data.documentType !== kind.toUpperCase() ||
    data.draftId !== null ||
    typeof data.registeredAt !== 'string' ||
    !data.registeredAt.trim() ||
    Number.isNaN(Date.parse(data.registeredAt)) ||
    !extracted ||
    typeof extracted !== 'object' ||
    !(
      extracted.academicYear === null ||
      Number.isInteger(extracted.academicYear)
    ) ||
    !(
      extracted.semester === null ||
      ['FIRST', 'SUMMER', 'SECOND', 'WINTER'].includes(extracted.semester ?? '')
    ) ||
    !(
      extracted.averageGpa === null ||
      (typeof extracted.averageGpa === 'number' &&
        Number.isFinite(extracted.averageGpa))
    ) ||
    !(
      extracted.topikLevel === null ||
      (Number.isInteger(extracted.topikLevel) &&
        extracted.topikLevel! >= 1 &&
        extracted.topikLevel! <= 6)
    ) ||
    (kind === 'transcript' &&
      (typeof extracted.averageGpa !== 'number' ||
        extracted.topikLevel !== null)) ||
    (kind === 'topik' &&
      (typeof extracted.topikLevel !== 'number' ||
        extracted.academicYear !== null ||
        extracted.semester !== null ||
        extracted.averageGpa !== null))
  ) {
    throw new Error('Invalid academic document response');
  }
  return data;
}
export async function previewAcademicDocument(
  kind: AcademicKind,
  file: File,
): Promise<AcademicDocument> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post<AcademicDocument>(
    `/students/me/documents/${kind}/preview`,
    form,
  );
  return data;
}
export async function confirmAcademicDocument(
  kind: AcademicKind,
  draftId: string,
): Promise<AcademicDocument> {
  const { data } = await apiClient.post<AcademicDocument>(
    `/students/me/documents/${kind}/${encodeURIComponent(draftId)}/confirm`,
  );
  return data;
}
