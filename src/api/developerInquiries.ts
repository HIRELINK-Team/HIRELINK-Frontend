import apiClient from './client';
import type {
  DeveloperInquiryCreateRequest,
  DeveloperInquiryCreateResponse,
} from '../types/employerAccount';

async function createDeveloperInquiry(
  request: DeveloperInquiryCreateRequest,
): Promise<DeveloperInquiryCreateResponse> {
  const { data } = await apiClient.post<DeveloperInquiryCreateResponse>(
    '/developer-inquiries',
    request,
  );
  return data;
}

export { createDeveloperInquiry };
