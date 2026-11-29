import apiClient from './client';
import type {
  EmployerMatchDetailResponse,
  EmployerMatchListQuery,
  EmployerMatchListResponse,
  DeleteEmployerMatchesRequest,
} from '../types/match';

async function getEmployerMatches(
  query: EmployerMatchListQuery = {},
): Promise<EmployerMatchListResponse> {
  const { data } = await apiClient.get<EmployerMatchListResponse>(
    '/matches/me',
    { params: query },
  );
  return data;
}

async function getEmployerMatchDetail(
  matchId: number,
): Promise<EmployerMatchDetailResponse> {
  const { data } = await apiClient.get<EmployerMatchDetailResponse>(
    `/matches/${matchId}`,
  );
  return data;
}

async function deleteEmployerMatches(
  jobPostingId: number,
  request: DeleteEmployerMatchesRequest,
): Promise<void> {
  await apiClient.delete(`/job-postings/${jobPostingId}/matches`, { data: request });
}

async function deleteAllEmployerMatches(jobPostingId: number): Promise<void> {
  await apiClient.delete(`/job-postings/${jobPostingId}/matches/all`);
}

export { deleteAllEmployerMatches, deleteEmployerMatches, getEmployerMatchDetail, getEmployerMatches };
