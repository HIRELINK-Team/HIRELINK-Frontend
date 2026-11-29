import { useEffect, useMemo, useState } from 'react';
import ConfirmModal from '../../components/common/ConfirmModal';
import { getAuthSessionVersion } from '../../api/accessToken';
import { getApiErrorResponse } from '../../api/errors';
import {
  confirmEmploymentPopup,
  getEmploymentPopups,
  type EmploymentPopup,
} from '../../api/student/employmentPopups';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { EMPLOYER_NOTIFICATION_MOCKS } from '../../data/employerNotificationsData';
import type {
  EmployerNotificationCategory,
  EmployerNotificationMock,
} from '../../types/employerNotification';

type NotificationItem = Omit<EmployerNotificationMock, 'category'> & {
  category: EmployerNotificationCategory | null;
  popup?: EmploymentPopup;
};

type NotificationFilter = 'ALL' | EmployerNotificationCategory;

const FILTERS: Array<{ value: NotificationFilter; label: string }> = [
  { value: 'ALL', label: '전체' },
  { value: 'NEW_APPLICANT', label: '신규 지원자' },
  { value: 'OFFER_ACCEPTED', label: '채용 제안 수락' },
  { value: 'VISA', label: '유학생 비자' },
];

function EmployerNotificationsPage() {
  const [session] = useState(getAuthSessionVersion);
  const [items, setItems] = useState<NotificationItem[]>(
    IS_DEMO_MODE ? EMPLOYER_NOTIFICATION_MOCKS : [],
  );
  const [selectedNotification, setSelectedNotification] =
    useState<NotificationItem | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] =
    useState<NotificationFilter>('ALL');

  useEffect(() => {
    if (IS_DEMO_MODE) return;
    let isActive = true;
    void getEmploymentPopups(session)
      .then((popups) => {
        if (!isActive || getAuthSessionVersion() !== session) return;
        setItems(
          popups.map((popup) => ({
            id: String(popup.notificationId),
            category:
              popup.type === 'APPLICATION_CREATED'
                ? 'NEW_APPLICANT'
                : popup.type === 'OFFER_ACCEPTED'
                  ? 'OFFER_ACCEPTED'
                  : null,
            message: popup.message,
            occurredAt: popup.createdAt
              ? new Date(popup.createdAt).toLocaleString('ko-KR')
              : '',
            isRead: false,
            popup,
          })),
        );
      })
      .catch((error: unknown) => {
        if (isActive && getAuthSessionVersion() === session)
          setErrorMessage(
            getApiErrorResponse(error)?.message ?? '알림을 불러오지 못했어요.',
          );
      });
    return () => {
      isActive = false;
    };
  }, [session]);

  const handleConfirm = async () => {
    if (!selectedNotification || isConfirming) return;
    setIsConfirming(true);
    setConfirmError(null);
    try {
      if (!IS_DEMO_MODE) {
        if (!selectedNotification.popup) return;
        await confirmEmploymentPopup(
          selectedNotification.popup.notificationId,
          session,
        );
        if (getAuthSessionVersion() !== session) return;
      }
      setItems((current) =>
        current.map((item) =>
          item.id === selectedNotification.id
            ? { ...item, isRead: true }
            : item,
        ),
      );
      setSelectedNotification(null);
    } catch (error: unknown) {
      setConfirmError(
        getApiErrorResponse(error)?.message ??
          '알림을 확인 처리하지 못했어요. 다시 시도해 주세요.',
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const notifications = useMemo(
    () =>
      selectedFilter === 'ALL'
        ? items
        : items.filter(
            (notification) => notification.category === selectedFilter,
          ),
    [items, selectedFilter],
  );

  return (
    <div className="w-full pt-[45px] pb-16">
      <header>
        <h1 className="text-[28px] leading-[1.25] font-semibold tracking-[-0.56px] text-[#1d1f20]">
          알림
        </h1>
        <p className="mt-1.5 text-base leading-5 font-normal text-[#55595b]">
          새로운 소식과 채용 진행 상황을 확인하세요
        </p>
      </header>

      <div
        className="mt-6 flex flex-wrap gap-2"
        role="tablist"
        aria-label="알림 유형"
      >
        {FILTERS.map((filter) => {
          const isSelected = selectedFilter === filter.value;
          const count = items.length;

          return (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedFilter(filter.value)}
              className={`h-8 cursor-pointer rounded-full px-5 text-base font-medium transition-colors ${
                isSelected
                  ? 'border border-[#006e59] bg-[#e5f8f3] text-[#006e59] shadow-[0_2px_3px_rgba(46,108,90,0.1)]'
                  : 'bg-white text-[#242424] shadow-[0_2px_3px_rgba(0,0,0,0.1)] hover:bg-[#f7f7f8]'
              }`}
            >
              {filter.label}
              {filter.value === 'ALL' && isSelected && (
                <span className="ml-1 font-semibold">{count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-3">
        {errorMessage && (
          <p role="alert" className="text-sm text-[#e11e1e]">
            {errorMessage}
          </p>
        )}
        {notifications.map((notification) => (
          <article
            key={notification.id}
            role="button"
            tabIndex={0}
            onClick={() => {
              setConfirmError(null);
              setSelectedNotification(notification);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setConfirmError(null);
                setSelectedNotification(notification);
              }
            }}
            className={`relative flex h-[85px] items-center rounded-xl border border-[rgba(112,115,124,0.16)] px-6 ${
              notification.isRead
                ? 'bg-[#f2f4f6]'
                : 'bg-white shadow-[0_2px_8px_-2px_rgba(23,23,25,0.10),0_1px_2px_rgba(23,23,25,0.06)]'
            }`}
          >
            <div
              aria-hidden="true"
              className="size-10 shrink-0 rounded-full bg-[#e6e8e9]"
            />
            <div className="ml-3 min-w-0">
              <div className="flex items-center gap-2">
                <p className="min-w-0 truncate text-base leading-5 font-medium text-[#1d1f20]">
                  {notification.message}
                </p>
                {!notification.isRead && (
                  <span
                    aria-label="안 읽음"
                    className="size-2 shrink-0 rounded-full bg-[#00b894]"
                  />
                )}
              </div>
              <p className="mt-0.5 text-sm leading-[1.25] font-normal text-[#707577]">
                {notification.occurredAt} ·{' '}
                {notification.isRead ? '읽음' : '안읽음'}
              </p>
            </div>
          </article>
        ))}

        {notifications.length === 0 && (
          <div className="rounded-xl border border-[rgba(112,115,124,0.16)] py-14 text-center text-sm text-[#70737c]">
            표시할 알림이 없어요
          </div>
        )}
      </div>
      {selectedNotification && (
        <ConfirmModal
          title="채용 알림"
          cancelLabel="닫기"
          confirmLabel="확인"
          onCancel={() => setSelectedNotification(null)}
          onConfirm={() => void handleConfirm()}
          isCancelDisabled={isConfirming}
          isConfirmDisabled={isConfirming}
        >
          <p className="mt-3 text-base text-[#55595b]">
            {selectedNotification.message}
          </p>
          <p className="mt-2 text-sm text-[#707577]">
            {selectedNotification.occurredAt}
          </p>
          {confirmError && (
            <p role="alert" className="mt-2 text-sm text-[#e11e1e]">
              {confirmError}
            </p>
          )}
        </ConfirmModal>
      )}
    </div>
  );
}

export default EmployerNotificationsPage;
