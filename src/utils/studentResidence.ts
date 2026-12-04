import type { StayExpirationNotice } from '../api/student/studentRegistrationRenewal';

function isDateOnly(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function hasResidenceExpired(
  expirationDate: string | null | undefined,
  now = new Date(),
) {
  if (!isDateOnly(expirationDate)) return false;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) =>
    parts.find((value) => value.type === type)?.value;
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  // The final registered expiration date is valid through the Korean calendar day.
  return expirationDate < today;
}

export type StayExpirationNoticeState = {
  kind: 'expired' | 'today' | 'expiring';
  stayExpirationDate: string;
  remainingDays: number | null;
};

export function getStayExpirationNoticeState(
  notice: StayExpirationNotice | null,
): StayExpirationNoticeState | null {
  if (notice?.show !== true || !isDateOnly(notice.stayExpirationDate))
    return null;
  const { stayExpirationDate, remainingDays } = notice;
  if (typeof remainingDays === 'number' && Number.isInteger(remainingDays)) {
    if (remainingDays > 30) return null;
    return {
      kind:
        remainingDays < 0
          ? 'expired'
          : remainingDays === 0
            ? 'today'
            : 'expiring',
      stayExpirationDate,
      remainingDays,
    };
  }
  return hasResidenceExpired(stayExpirationDate)
    ? { kind: 'expired', stayExpirationDate, remainingDays: null }
    : null;
}
