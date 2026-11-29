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
  onBack,
}: StudentApplicationDetailPageProps) {
  return (
    <RecommendedJobDetail
      context="application"
      contactPhone={application.status === 'HIRED' ? contactPhone : null}
      job={{
        ...application.job,
        applicationStatus: application.status === 'HIRED' ? 'COMPLETED' : application.apiStatus ?? (application.status === 'OFFER_WAITING' ? 'OFFERED' : 'WAITING_RESPONSE'),
        showsApplyButton: false,
      }}
      onBack={onBack}
    />
  );
}
