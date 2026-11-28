import { getStudentAgreementId } from './socialTerms';
import type { StudentOnboardingTermAgreements } from '../pages/student/StudentTermsAgreementPage';
import type {
  TermAgreementsRequest,
  TermOverview,
} from '../types/termAgreement';

type AgreementId = keyof StudentOnboardingTermAgreements;
type MappedTerm = TermOverview & { agreementId: AgreementId };

// Assign a version only after the corresponding displayed text is verified.
export const VERIFIED_BODY_VERSIONS: Record<AgreementId, string | null> = {
  serviceTerms: 'v1',
  personalInformationCollection: 'v1',
  thirdPartyProvision: 'v1',
  uniqueIdentification: 'v1',
  marketing: 'v1',
};

export function mapGeneralStudentTerms(terms: TermOverview[]): MappedTerm[] {
  const seenIds = new Set<number>();
  const seenAgreements = new Set<AgreementId>();
  const mapped: MappedTerm[] = [];
  for (const term of terms) {
    const agreementId = getStudentAgreementId(term.termTypeName);
    if (!agreementId) continue;
    if (
      !Number.isInteger(term.termTypeId) ||
      seenIds.has(term.termTypeId) ||
      seenAgreements.has(agreementId)
    ) {
      throw new Error('약관 정보를 확인할 수 없어요. 다시 시도해 주세요.');
    }
    seenIds.add(term.termTypeId);
    seenAgreements.add(agreementId);
    mapped.push({ ...term, agreementId });
  }
  if (
    (Object.keys(VERIFIED_BODY_VERSIONS) as AgreementId[]).some(
      (id) => !seenAgreements.has(id),
    )
  ) {
    throw new Error('약관 목록을 확인할 수 없어요. 다시 시도해 주세요.');
  }
  return mapped;
}

export function buildGeneralStudentAgreements(
  terms: MappedTerm[],
  agreements: StudentOnboardingTermAgreements,
  versions: Record<AgreementId, string | null> = VERIFIED_BODY_VERSIONS,
): TermAgreementsRequest {
  return {
    agreements: terms.map((term) => {
      const version = versions[term.agreementId];
      if (!version || !term.currentVersion || version !== term.currentVersion) {
        throw new Error(
          '표시된 약관의 버전을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.',
        );
      }
      return {
        termTypeId: term.termTypeId,
        version,
        isAgreed: agreements[term.agreementId],
      };
    }),
  };
}
