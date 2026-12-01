import { RecommendedJobDetail } from '../../components/student/matching/RecommendedJobDetail';
import type { StudentApplicationCardModel } from '../../types/studentApplication';

type StudentApplicationDetailPageProps = {
  application: StudentApplicationCardModel;
  contactPhone?: string | null;
  isOfferActionPending?: boolean;
  isWithdrawalPending?: boolean;
  onAcceptOffer?: () => void;
  onBack?: () => void;
  onDeclineOffer?: () => void;
  onWithdraw?: () => void;
  showOfferActions?: boolean;
  showWithdrawAction?: boolean;
};

export default function StudentApplicationDetailPage({
  application,
  contactPhone,
  isOfferActionPending,
  onAcceptOffer,
  onBack,
  onDeclineOffer,
  showOfferActions = false,
}: StudentApplicationDetailPageProps) {
  return (
    <RecommendedJobDetail
      context="application"
      canRespondToOffer={
        showOfferActions &&
        application.offerStatus === 'PENDING' &&
        application.offerId != null
      }
      contactPhone={application.status === 'HIRED' ? contactPhone : null}
      isOfferActionPending={isOfferActionPending}
      onAcceptOffer={onAcceptOffer}
      onDeclineOffer={onDeclineOffer}
      job={{
        ...application.job,
        applicationStatus:
          application.status === 'HIRED'
            ? 'COMPLETED'
            : (application.apiStatus ??
              (application.status === 'OFFER_WAITING'
                ? 'OFFERED'
                : 'WAITING_RESPONSE')),
        showsApplyButton: false,
      }}
      onBack={onBack}
    />
  );
}
