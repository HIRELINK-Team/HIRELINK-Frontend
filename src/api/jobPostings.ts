import { apiClient } from './client';
import type { StudentJobPostingDetail } from '../types/studentJobPosting';
import type {
  CloseJobPostingResponse,
  CreateJobPostingRequest,
  CreateJobPostingResponse,
  JobPostingDetailResponse,
  JobPostingListQuery,
  JobPostingListResponse,
  UpdateJobPostingRequest,
  UpdateJobPostingResponse,
} from '../types/jobPosting';

export async function getJobPosting<TResponse = unknown>(
  jobPostingId: string | number,
): Promise<TResponse> {
  const { data } = await apiClient.get<TResponse>(
    `/job-postings/${encodeURIComponent(String(jobPostingId))}`,
  );

  return data;
}

export function getStudentJobPosting(jobPostingId: string | number) {
  return getJobPosting<StudentJobPostingDetail>(jobPostingId);
}

async function getMyJobPostings(
  query: JobPostingListQuery = {},
): Promise<JobPostingListResponse> {
  const { data } = await apiClient.get<JobPostingListResponse>(
    '/employers/me/job-postings',
    { params: query },
  );
  return data;
}

async function getJobPostingDetail(
  jobPostingId: number,
): Promise<JobPostingDetailResponse> {
  const { data } = await apiClient.get<JobPostingDetailResponse>(
    `/job-postings/${jobPostingId}`,
  );
  return data;
}

async function createJobPosting(
  request: CreateJobPostingRequest,
): Promise<CreateJobPostingResponse> {
  const { data } = await apiClient.post<CreateJobPostingResponse>(
    '/job-postings',
    request,
  );
  return data;
}

async function updateJobPosting(
  jobPostingId: number,
  request: UpdateJobPostingRequest,
): Promise<UpdateJobPostingResponse> {
  const { data } = await apiClient.patch<UpdateJobPostingResponse>(
    `/job-postings/${jobPostingId}`,
    request,
  );
  return data;
}

async function closeJobPosting(
  jobPostingId: number,
): Promise<CloseJobPostingResponse> {
  const { data } = await apiClient.patch<CloseJobPostingResponse>(
    `/job-postings/${jobPostingId}/close`,
  );
  return data;
}

export {
  closeJobPosting,
  createJobPosting,
  getJobPostingDetail,
  getMyJobPostings,
  updateJobPosting,
};
