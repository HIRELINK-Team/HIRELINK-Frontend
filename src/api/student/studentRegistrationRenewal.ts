import { apiClient } from '../client';

export type RegistrationRenewalFront = {
  renewalId?: string;
  name?: string;
  nationalityCode?: string;
  visaCode?: string;
  registrationNumber?: string;
  issueDate?: string;
  renewalExpiresAt?: string;
};

export type RegistrationRenewalVerification = {
  renewalId?: string;
  serialNumber?: string | null;
  stayExpiresOn?: string;
  cardVerified?: boolean;
  documentVerified?: boolean;
  requiresStayDocument?: boolean;
  renewalExpiresAt?: string;
};

export type RegistrationRenewalConfirmation = {
  name?: string;
  nationalityCode?: string;
  registrationVisaCode?: string;
  visaCode?: string;
  studyProgram?:
    'ASSOCIATE' | 'BACHELOR' | 'MASTER' | 'DOCTORATE' | 'EXCHANGE' | null;
  stayExpirationDate?: string;
  serviceSupported?: boolean;
  supportMessage?: string | null;
  active?: boolean;
  issuedAt?: string | null;
  registeredAt: string;
};

export type StayExpirationNotice = {
  show?: boolean;
  stayExpirationDate?: string | null;
  remainingDays?: number | null;
  message?: string | null;
};

export async function getStudentRegistration(): Promise<RegistrationRenewalConfirmation> {
  const { data } = await apiClient.get<RegistrationRenewalConfirmation>(
    '/students/me/registration',
  );
  return data;
}

async function uploadRenewalFile<T>(url: string, file: File): Promise<T> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post<T>(url, form);
  return data;
}

export function submitRegistrationRenewalFront(file: File) {
  return uploadRenewalFile<RegistrationRenewalFront>(
    '/students/me/registration-renewals/front',
    file,
  );
}

export function submitRegistrationRenewalBack(renewalId: string, file: File) {
  return uploadRenewalFile<RegistrationRenewalVerification>(
    `/students/me/registration-renewals/${encodeURIComponent(renewalId)}/back`,
    file,
  );
}

export function submitRegistrationRenewalStayDocument(
  renewalId: string,
  file: File,
) {
  return uploadRenewalFile<RegistrationRenewalVerification>(
    `/students/me/registration-renewals/${encodeURIComponent(renewalId)}/stay-document`,
    file,
  );
}

export async function confirmRegistrationRenewal(
  renewalId: string,
): Promise<RegistrationRenewalConfirmation> {
  const { data } = await apiClient.post<RegistrationRenewalConfirmation>(
    `/students/me/registration-renewals/${encodeURIComponent(renewalId)}/confirm`,
  );
  return data;
}

export async function claimStayExpirationNotice(): Promise<StayExpirationNotice> {
  const { data } = await apiClient.post<StayExpirationNotice>(
    '/students/me/stay-expiration-notice/claim',
  );
  return data;
}
