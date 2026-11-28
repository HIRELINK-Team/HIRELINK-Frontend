import { apiClient } from '../client';

import type {
  TermAgreementsRequest,
  TermAgreementsResponse,
  TermOverviewResponse,
  LocationConsentResponse,
} from '../../types/termAgreement';

export async function getLocationConsent(): Promise<LocationConsentResponse> {
  const { data } = await apiClient.get<LocationConsentResponse>(
    '/users/me/term-agreements/location',
  );
  return data;
}

export async function getMyTermAgreements(): Promise<TermOverviewResponse> {
  const { data } = await apiClient.get<TermOverviewResponse>(
    '/users/me/term-agreements',
  );
  return data;
}

export async function updateMyTermAgreements(
  requestBody: TermAgreementsRequest,
): Promise<TermAgreementsResponse> {
  const { data } = await apiClient.put<TermAgreementsResponse>(
    '/users/me/term-agreements',
    requestBody,
  );

  return data;
}
