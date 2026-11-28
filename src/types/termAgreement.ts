export type TermOverview = {
  termTypeId: number;
  termTypeName: string;
  isRequired: boolean;
  currentVersion: string | null;
  isAgreed: boolean;
  agreedAt: string | null;
  agreedVersion: string | null;
};

export type TermOverviewResponse = { terms: TermOverview[] };

export type LocationConsentResponse = {
  termTypeId: number;
  termTypeName: string;
  isAgreed: boolean;
  agreedAt: string | null;
  agreedVersion: string | null;
  currentVersion: string | null;
};

export type TermAgreementRequestItem = {
  termTypeId: number;
  version: string;
  isAgreed: boolean;
};

export type TermAgreementsRequest = {
  agreements: TermAgreementRequestItem[];
};

export type TermAgreementResponseItem = Omit<
  TermAgreementRequestItem,
  'version'
> & {
  agreedAt: string | null;
  agreedVersion: string | null;
};

export type TermAgreementsResponse = {
  agreements: TermAgreementResponseItem[];
};

/**
 * Employer onboarding compatibility types.
 * The backend endpoint accepts numeric term type IDs.
 */
export interface TermAgreementItem {
  termTypeId: number;
  isAgreed: boolean;
}

export interface UpdateTermAgreementsRequest {
  agreements: TermAgreementItem[];
}

export interface UpdateTermAgreementResponseItem {
  termTypeId: number;
  isAgreed: boolean;
  agreedAt: string | null;
}

export interface UpdateTermAgreementsResponse {
  agreements: UpdateTermAgreementResponseItem[];
}
