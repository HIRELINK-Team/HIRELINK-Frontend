import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getAuthSessionVersion } from '../../../api/accessToken';
import { EmploymentOfferModal } from '../matching/EmploymentOfferModal';
import type { StudentApplication } from '../../../types/studentApplication';
import {
  confirmEmploymentPopup,
  getEmploymentPopups,
  type EmploymentPopup,
} from '../../../api/student/employmentPopups';

let loadRequest: {
  session: number;
  promise: Promise<EmploymentPopup[]>;
} | null = null;
let confirmation: {
  session: number;
  id: number;
  promise: Promise<void>;
} | null = null;
let confirmedSession: number | null = null;
let confirmedIds = new Set<number>();

function getConfirmedIds(session: number) {
  if (confirmedSession !== session) {
    confirmedSession = session;
    confirmedIds = new Set();
  }
  return confirmedIds;
}
function loadOnce(session: number) {
  if (loadRequest?.session !== session) {
    const promise = getEmploymentPopups(session)
      .then(async (items) => {
        const pending = confirmation;
        if (pending?.session === session) await pending.promise.catch(() => {});
        if (getAuthSessionVersion() !== session) return [];
        const seen = new Set(getConfirmedIds(session));
        return items.filter((item) => {
          if (seen.has(item.notificationId)) return false;
          seen.add(item.notificationId);
          return true;
        });
      })
      .finally(() => {
        if (loadRequest?.promise === promise) loadRequest = null;
      });
    loadRequest = { session, promise };
  }
  return loadRequest.promise;
}
function confirmOnce(session: number, id: number) {
  if (confirmation?.session === session && confirmation.id === id)
    return confirmation.promise;
  const promise = confirmEmploymentPopup(id, session)
    .then(() => {
      if (getAuthSessionVersion() === session) getConfirmedIds(session).add(id);
    })
    .finally(() => {
      if (confirmation?.promise === promise) confirmation = null;
    });
  confirmation = { session, id, promise };
  return promise;
}

export function EmploymentPopups({
  session,
  offerApplications,
  reloadKey = 0,
}: {
  session: number;
  offerApplications?: readonly Pick<
    StudentApplication,
    'offerId' | 'workplaceName' | 'jobTitle'
  >[];
  reloadKey?: number;
}) {
  const { t } = useTranslation();
  const [items, setItems] = useState<EmploymentPopup[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const confirmLock = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    let isActive = true;
    active.current = true;
    void loadOnce(session)
      .then((result) => {
        if (isActive && getAuthSessionVersion() === session) {
          setItems(result);
          setError('');
          setLoading(false);
        }
      })
      .catch(() => {
        if (isActive && getAuthSessionVersion() === session) {
          setError('채용 알림을 불러오지 못했어요.');
          setLoading(false);
        }
      });
    return () => {
      isActive = false;
      active.current = false;
    };
  }, [session, attempt, reloadKey]);
  const current = offerApplications
    ? items.find(
        (item) =>
          item.type === 'OFFER_CREATED' &&
          offerApplications.some(
            (application) => application.offerId === item.employmentOfferId,
          ),
      )
    : items[0];
  const currentOffer = offerApplications?.find(
    (application) => application.offerId === current?.employmentOfferId,
  );
  const confirm = async () => {
    if (!current || confirmLock.current || getAuthSessionVersion() !== session)
      return;
    confirmLock.current = true;
    setConfirming(true);
    setError('');
    try {
      await confirmOnce(session, current.notificationId);
      if (active.current && getAuthSessionVersion() === session)
        setItems((previous) =>
          previous.filter(
            (item) => item.notificationId !== current.notificationId,
          ),
        );
    } catch {
      if (active.current && getAuthSessionVersion() === session)
        setError('알림을 확인하지 못했어요. 다시 시도해 주세요.');
    } finally {
      confirmLock.current = false;
      if (active.current && getAuthSessionVersion() === session)
        setConfirming(false);
    }
  };
  if (loading || (!current && !error)) return null;
  if (currentOffer) {
    return (
      <EmploymentOfferModal
        companyName={currentOffer.workplaceName}
        jobTitle={currentOffer.jobTitle}
        error={error}
        isConfirming={confirming}
        onClose={() => void confirm()}
      />
    );
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="채용 알림"
        className="w-full max-w-[340px] rounded-[20px] bg-[#F5F5F5] p-6 text-center"
      >
        <p>{current ? current.message : error}</p>
        {current && error && (
          <p role="alert" className="text-sm text-[#D33]">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={confirming}
          className="mt-4 h-12 w-full rounded-xl bg-[#00B894] text-white disabled:bg-[#B0B8C1]"
          onClick={
            current
              ? () => void confirm()
              : () => {
                  setError('');
                  setLoading(true);
                  setAttempt((value) => value + 1);
                }
          }
        >
          {current ? t('common.confirm') : '다시 시도'}
        </button>
        {!current && (
          <button
            type="button"
            onClick={() => setError('')}
            className="mt-2 h-12 w-full rounded-xl bg-[#B8EBDD]"
          >
            닫기
          </button>
        )}
      </section>
    </div>
  );
}
