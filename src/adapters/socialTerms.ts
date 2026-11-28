import type { StudentOnboardingTermAgreements } from '../pages/student/StudentTermsAgreementPage';
import type {
  SocialSignupTerm,
  SocialSignupTermsRequest,
} from '../types/socialTerms';

type AgreementId = keyof StudentOnboardingTermAgreements;
type MappedSocialTerm = SocialSignupTerm & { agreementId: AgreementId };

export function getStudentAgreementId(
  termTypeName: string,
): AgreementId | undefined {
  const name = termTypeName.replace(/[\s·ㆍ.]/g, '').replace(/동의$/, '');
  if (name === '서비스이용약관') return 'serviceTerms';
  if (name === '개인정보수집이용' || name === '개인정보수집및이용')
    return 'personalInformationCollection';
  if (name === '개인정보제3자제공') return 'thirdPartyProvision';
  if (name === '고유식별정보수집이용' || name === '고유식별정보수집및이용')
    return 'uniqueIdentification';
  if (name === '마케팅정보수신') return 'marketing';
  return undefined;
}

export function mapStudentSocialTerms(
  terms: SocialSignupTerm[],
): MappedSocialTerm[] | null {
  const seen = new Set<AgreementId>();
  const mapped: MappedSocialTerm[] = [];
  for (const term of terms) {
    const agreementId = getStudentAgreementId(term.termTypeName);
    if (!agreementId || seen.has(agreementId) || !term.currentVersion)
      return null;
    seen.add(agreementId);
    mapped.push({ ...term, agreementId });
  }
  return mapped.length > 0 ? mapped : null;
}

export function mapStudentSocialTermAgreements(
  terms: MappedSocialTerm[],
  agreements: StudentOnboardingTermAgreements,
): SocialSignupTermsRequest {
  if (terms.some((term) => term.currentVersion !== 'v1')) {
    throw new Error('표시된 약관의 버전이 변경되었어요. 다시 확인해 주세요.');
  }
  return {
    agreements: terms.map((term) => ({
      termTypeId: term.termTypeId,
      version: 'v1',
      isAgreed: agreements[term.agreementId],
    })),
  };
}
