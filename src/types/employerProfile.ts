import type { BusinessTypeName } from './workplace';

export type EmployerIndustryCode = BusinessTypeName;

export interface EmployerBusinessProfile {
  name: string;
  industry: EmployerIndustryCode;
  address: string;
  detailAddress: string;
  registrationNumber: string;
  representativeName: string;
}

/** 프로필 화면과 온보딩에서 사용하는 화면용 모델입니다. */
export interface EmployerProfile {
  name: string;
  phone: string;
  email: string | null;
  position: string | null;
  business: EmployerBusinessProfile;
}

/** GET /api/employers/me/profile 응답입니다. */
export interface EmployerProfileResponse {
  employerId: number;
  name: string;
  email: string | null;
  phoneNumber: string;
  position: string | null;
}

export type EmployerAcquisitionChannel = 'SEARCH' | 'REFERRAL' | 'OTHER';

export interface CreateEmployerProfileRequest {
  name: string;
  acquisitionChannel: EmployerAcquisitionChannel;
}

/** POST /api/employers/me/profile 응답입니다. */
export interface CreateEmployerProfileResponse extends EmployerProfileResponse {
  acquisitionChannel: EmployerAcquisitionChannel;
}

export interface UpdateEmployerProfileRequest {
  name?: string;
  position?: string | null;
}

export interface EmployerAddress {
  id: string;
  postalCode: string;
  roadAddress: string;
  lotAddress: string;
  latitude: number;
  longitude: number;
}

/** Demo Mode에서만 사용하는 주소 결과입니다. */
export type EmployerAddressMock = EmployerAddress;
