export type EmployerStudentDocumentStatusKind =
  'registration' | 'enrollment' | 'transcript' | 'topik';

export type EmployerStudentDocumentStatus = {
  kind: EmployerStudentDocumentStatusKind;
  registered: boolean;
  /** Latest final registration timestamp, not the document issue date. */
  registeredAt: string | null;
  expiresOn: string | null;
  originalAvailable: boolean;
};

export type EmployerStudentDocumentsResponse = {
  matchId: number;
  totalCount: number;
  registeredCount: number;
  documents: EmployerStudentDocumentStatus[];
};
