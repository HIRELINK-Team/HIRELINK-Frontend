import { apiClient } from '../client';
import { getAuthSessionVersion } from '../accessToken';

export type EmploymentPopup = {
  notificationId: number;
  type:
    | 'APPLICATION_CREATED'
    | 'APPLICATION_REJECTED'
    | 'OFFER_CREATED'
    | 'OFFER_ACCEPTED'
    | 'OFFER_REJECTED';
  message: string;
  applicationId?: number;
  employmentOfferId?: number | null;
  createdAt?: string;
};

function ensureSession(session: number) {
  return (data: unknown) => {
    if (getAuthSessionVersion() !== session)
      throw new Error('인증 세션이 변경되었습니다.');
    return data;
  };
}
export async function getEmploymentPopups(
  session: number,
): Promise<EmploymentPopup[]> {
  const { data } = await apiClient.get<{ notifications?: EmploymentPopup[] }>(
    '/notifications/popups',
    { transformRequest: [ensureSession(session)] },
  );
  if (
    !Array.isArray(data?.notifications) ||
    data.notifications.some(
      (item) =>
        !Number.isSafeInteger(item.notificationId) ||
        item.notificationId <= 0 ||
        typeof item.message !== 'string' ||
        !item.message.trim(),
    )
  )
    throw new Error('채용 알림 정보를 확인할 수 없어요.');
  return data.notifications;
}

export async function confirmEmploymentPopup(
  notificationId: number,
  session: number,
): Promise<void> {
  const { data } = await apiClient.patch<{
    notificationId?: number;
    confirmedAt?: string;
  }>(`/notifications/popups/${notificationId}/confirm`, undefined, {
    transformRequest: [ensureSession(session)],
  });
  if (
    data?.notificationId !== notificationId ||
    !data.confirmedAt ||
    Number.isNaN(Date.parse(data.confirmedAt))
  )
    throw new Error('알림 확인 결과를 확인할 수 없어요. 다시 시도해 주세요.');
}
