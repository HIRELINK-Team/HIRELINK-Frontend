import type {
  CreateEmployerProfileRequest,
  EmployerAcquisitionChannel,
  EmployerIndustryCode,
} from './employerProfile';
import type { CreateWorkplaceRequest } from './workplace';
import type { SocialSignupTerm } from './socialTerms';

export interface EmployerOnboardingNavigationState {
  verifiedPhoneNumber?: string;
  managerDraft?: Pick<
    EmployerOnboardingForm['manager'],
    'name' | 'referralSource'
  >;
  step?: OnboardingStep;
  previousStep?: OnboardingStep;
  canGoBackToTerms?: boolean;
  signupStep?: 'manager';
  termsSnapshot?: SocialSignupTerm[];
}

export interface EmployerOnboardingAttemptResponse {
  attemptId: string;
  expiresAt: string;
}

export interface EmployerOnboardingStatusResponse {
  userId: number;
  status: 'REQUIRED' | 'COMPLETED';
  nextStep: 'BASIC_INFORMATION' | 'DASHBOARD';
  completedAt: string | null;
}

export interface EmployerOnboardingRequest {
  profile: CreateEmployerProfileRequest;
  workplace: CreateWorkplaceRequest;
}

export interface EmployerOnboardingCompleteResponse {
  userId: number;
  workplaceId: number;
  completedAt: string;
}

export type ReferralSourceCode = EmployerAcquisitionChannel;
export type EmployeeCountCode = 'UNDER_FIVE' | 'FIVE_OR_MORE';
export type OnboardingStep = 1 | 2;

export interface EmployerOnboardingForm {
  manager: {
    name: string;
    phoneParts: [string, string, string];
    verificationCode: string;
    referralSource: ReferralSourceCode | '';
  };
  business: {
    name: string;
    registrationNumberParts: [string, string, string];
    registrationFile: File | null;
    industry: EmployerIndustryCode | '';
    employeeCount: EmployeeCountCode | '';
    address: string;
    latitude: number | null;
    longitude: number | null;
    detailAddress: string;
  };
}
