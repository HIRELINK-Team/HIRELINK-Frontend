import { apiClient } from '../client';

import type {
  TermAgreementsRequest,
  TermAgreementsResponse,
  TermOverviewResponse,
} from '../../types/termAgreement';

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
