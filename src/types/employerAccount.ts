export interface DeveloperInquiryCreateRequest {
  replyEmail: string;
  inquiryType: string;
  title: string;
  content: string;
}

export interface DeveloperInquiryCreateResponse {
  inquiryId: number;
  submittedAt: string;
}

export type EmployerWithdrawalReason =
  'NO_LONGER_HIRING' | 'NO_SUITABLE_STUDENTS' | 'DIFFICULT_TO_USE' | 'OTHER';

export interface EmployerWithdrawalRequest {
  confirmed: boolean;
  retainForRecovery: boolean;
  reasons: EmployerWithdrawalReason[];
  otherReason?: string;
}

export interface EmployerWithdrawalResponse {
  requestedAt?: string;
  recoveryDeadline?: string | null;
  finalizedAt?: string | null;
  cleanupPending?: boolean;
}
