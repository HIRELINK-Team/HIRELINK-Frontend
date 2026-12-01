import backIcon from '../../assets/icons/student/documents/back.svg';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import matchingConditionChevronIcon from '../../assets/icons/student/my/matching-condition-chevron.svg';
import matchingConditionNoticeImage from '../../assets/images/student/my/matching-condition-notice.png';
import refreshQuestionImage from '../../assets/images/student/my/work-condition-illustration.png';
import { MatchingPriorityList } from '../../components/student/onboarding/MatchingPriorityList';
import type {
  MatchingPriority,
  MatchingPriorityId,
} from '../../types/matchingPriority';

type MatchingConditionId =
  'industry' | 'location' | 'work-time' | 'start-date' | 'priority';

type MatchingConditionSummaryId = Exclude<MatchingConditionId, 'priority'>;

type MatchingConditionSummaryValues = Partial<
  Record<MatchingConditionSummaryId, string | string[]>
>;

type StudentMatchingConditionManagementPageProps = {
  hasChanges?: boolean;
  isLoading?: boolean;
  onApply?: () => boolean | Promise<boolean>;
  onRefresh?: () => Promise<boolean>;
  onBack?: () => void;
  onConditionClick?: (conditionId: MatchingConditionId) => void;
  onPriorityChange?: (priorityOrder: MatchingPriorityId[]) => void;
  priorityOrder?: readonly MatchingPriorityId[];
  summaryValues?: MatchingConditionSummaryValues;
};

const MATCHING_CONDITION_SUMMARIES = [
  { id: 'industry', label: '희망 직종', value: '음식점·카페' },
  { id: 'location', label: '희망 근무지역', value: '주소 미입력' },
  {
    id: 'work-time',
    label: '희망 근무시간',
    value: ['월 18:00 - 22:00', '수 18:00 - 22:00'],
  },
  {
    id: 'start-date',
    label: '근무 시작일',
    value: '2025.10.20부터 (바로 가능)',
  },
] as const;

const MATCHING_PRIORITY_CARDS = [
  {
    description: '원하는 시간대에 일하고 싶어요.',
    id: 'workTime',
    title: '근무시간',
  },
  { description: '만족스러운 급여를 받고 싶어요.', id: 'wage', title: '급여' },
  {
    description: '집 가까운 곳에서 일하고 싶어요.',
    id: 'distance',
    title: '거리',
  },
  {
    description: '원하는 분야에서 일하고 싶어요.',
    id: 'industry',
    title: '업종',
  },
] as const;

export default function StudentMatchingConditionManagementPage({
  hasChanges = false,
  isLoading = false,
  onApply,
  onRefresh,
  onBack,
  onConditionClick,
  onPriorityChange,
  priorityOrder,
  summaryValues,
}: StudentMatchingConditionManagementPageProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRefreshPrompt, setShowRefreshPrompt] = useState(false);
  const [actionError, setActionError] = useState('');
  const submittingRef = useRef(false);
  const handleApply = async () => {
    if (
      !hasChanges ||
      isLoading ||
      isSubmitting ||
      submittingRef.current ||
      !onApply
    )
      return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setActionError('');
    try {
      if (await onApply()) setShowRefreshPrompt(true);
      else setActionError(t('my.matchingConditions.saveError'));
    } catch {
      setActionError(t('my.matchingConditions.saveError'));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };
  const handleRefresh = async () => {
    if (!onRefresh || isSubmitting || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setActionError('');
    try {
      if (!(await onRefresh()))
        setActionError('추천을 갱신하지 못했어요. 다시 시도해 주세요.');
    } catch {
      setActionError('추천을 갱신하지 못했어요. 다시 시도해 주세요.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };
  const handleConditionClick = (conditionId: MatchingConditionId) => {
    onConditionClick?.(conditionId);
  };
  const displayedPriorityOrder =
    priorityOrder && priorityOrder.length > 0
      ? priorityOrder
      : MATCHING_PRIORITY_CARDS.map((priorityCard) => priorityCard.id);
  const displayedPriorities: MatchingPriority[] =
    displayedPriorityOrder.flatMap((priorityId) => {
      const priorityCard = MATCHING_PRIORITY_CARDS.find(
        (currentPriority) => currentPriority.id === priorityId,
      );

      return priorityCard
        ? [
            {
              description: t(`my.matchingConditions.priority.${priorityCard.id}.description`),
              id: priorityCard.id,
              label: t(`my.matchingConditions.priority.${priorityCard.id}.title`),
            },
          ]
        : [];
    });

  return (
    <main
      aria-busy={isLoading}
      className="mx-auto min-h-[1074px] w-full max-w-[390px] bg-[#F5F5F5] px-6 pt-[61px] pb-[34px] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]"
    >
      <button
        aria-label={t('common.back')}
        className="grid size-8 -ml-[10px] place-items-center border-0 bg-transparent p-0"
        type="button"
        onClick={onBack}
      >
        <img alt="" className="h-4 w-2" src={backIcon} />
      </button>

      <h1 className="m-0 mt-[18px] text-[26px] leading-[1.5] font-semibold">
        {t('my.matchingConditions.title')}
      </h1>

      <section className="mt-[12px] flex h-[82px] items-center rounded-[20px] bg-[#E6E8E9]">
        <img
          alt=""
          className="ml-[22px] h-[55.475px] w-[55.475px] shrink-0 object-contain"
          src={matchingConditionNoticeImage}
        />
        <p className="m-0 ml-[18.5px] text-[15px] leading-[1.5] font-bold">
          {t('my.matchingConditions.prompt').split('\n').map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}
        </p>
      </section>
      <p className="m-0 mt-[6px] text-[12px] leading-[1.5] text-[#8B95A1]">
        {t('my.matchingConditions.description')}
      </p>

      <section className="-mx-6 mt-[24px] border-y border-[#E5E8EB]">
        {MATCHING_CONDITION_SUMMARIES.map((condition) => {
          const value = summaryValues?.[condition.id] ?? t('my.matchingConditions.notSet');
          const isWorkTimeSummary =
            condition.id === 'work-time' && Array.isArray(value);

          return (
            <button
              className={`flex w-full items-center border-0 border-b border-[#E5E8EB] bg-transparent px-6 text-left last:border-b-0 ${
                isWorkTimeSummary
                  ? 'min-h-[76px] items-start py-3'
                  : Array.isArray(value)
                    ? 'h-[76px]'
                    : 'h-11'
              }`}
              key={condition.id}
              type="button"
              onClick={() => handleConditionClick(condition.id)}
            >
              <span
                className={`w-[102px] shrink-0 text-[13px] leading-[1.5] text-[#8B95A1] ${
                  isWorkTimeSummary ? 'pt-1' : ''
                }`}
              >
                {t(`my.matchingConditions.summary.${condition.id}`)}
              </span>
              {isWorkTimeSummary ? (
                <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                  {value.map((summaryValue, index) => (
                    <span
                      className="rounded-full bg-[#E9EDF2] px-2 py-1 text-[12px] leading-[1.3] text-[#4E5968]"
                      key={`${summaryValue}-${index}`}
                    >
                      {summaryValue}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="min-w-0 flex-1 text-[13px] leading-[1.5] text-[#191F28]">
                  {Array.isArray(value)
                    ? value.map((summaryValue) => (
                        <span className="block" key={summaryValue}>
                          {summaryValue}
                        </span>
                      ))
                    : value}
                </span>
              )}
              <img
                alt=""
                className={`ml-3 h-[13.0958px] w-[5.99994px] shrink-0 -scale-x-100 ${
                  isWorkTimeSummary ? 'mt-1.5' : ''
                }`}
                src={matchingConditionChevronIcon}
              />
            </button>
          );
        })}
      </section>

      <h2 className="m-0 mt-[21px] ml-[2px] text-[20px] leading-[1.4] font-semibold">
        {t('my.matchingConditions.importance')}
      </h2>
      <section className="mt-[18px]">
        <MatchingPriorityList
          highlightOnDragOnly
          priorities={displayedPriorities}
          onChange={(nextPriorities) =>
            onPriorityChange?.(nextPriorities.map((priority) => priority.id))
          }
        />
      </section>

      <button
        className="mt-[29px] h-[57px] w-full rounded-[15px] border-0 bg-[#00B894] text-[20px] leading-[1.5] font-medium text-[#F5F5F5] disabled:cursor-not-allowed disabled:bg-[#B3B8B9]"
        type="button"
        disabled={!hasChanges || isLoading || isSubmitting}
        onClick={() => void handleApply()}
      >
        {t('my.profile.saveChanges')}
      </button>
      {!showRefreshPrompt && actionError && <p role="alert" className="text-[13px] text-[#E05260]">{actionError}</p>}
      {showRefreshPrompt && (
        <div className="fixed inset-0 z-40 flex justify-center" role="dialog" aria-modal="true" aria-labelledby="matching-refresh-title">
          <div className="flex h-full w-full max-w-[390px] items-center justify-center bg-black/50 px-6">
            <div className="w-full max-w-[313px] rounded-[20px] bg-[#F5F5F5] px-[19px] pt-[47px] pb-[19px] text-center">
              <img alt="" className="student-3d-illustration mx-auto h-[106px] w-[93px] object-contain" src={refreshQuestionImage} />
              <h2 id="matching-refresh-title" className="m-0 mt-[14px] text-[20px] leading-[1.5] font-semibold">추천을 갱신할까요?</h2>
              {actionError && <p role="alert" className="mt-2 text-[13px] text-[#E05260]">{actionError}</p>}
              <button className="mt-[25px] h-[46px] w-full rounded-[15px] border-0 bg-[#00B894] text-[17px] font-medium text-white disabled:opacity-60" disabled={isSubmitting} type="button" onClick={() => void handleRefresh()}>갱신할래요</button>
              <button className="mt-2 h-[46px] w-full rounded-[15px] border-0 bg-[#B8EBDD] text-[17px] font-medium text-[#006E59] disabled:opacity-60" disabled={isSubmitting} type="button" onClick={() => { setShowRefreshPrompt(false); setActionError(''); }}>다시 돌아갈래요</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
