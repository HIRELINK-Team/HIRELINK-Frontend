import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { EmploymentOfferModal } from '../matching/EmploymentOfferModal';
import {
  getAccessToken,
  getAuthSessionVersion,
} from '../../../api/accessToken';
import {
  confirmEmploymentPopup,
  getEmploymentPopups,
} from '../../../api/student/employmentPopups';
import { IS_DEMO_MODE } from '../../../config/demoMode';
import { studentDataSource } from '../../../services/studentDataSource';
import type { StudentApplication } from '../../../types/studentApplication';

const POPUP_POLLING_INTERVAL_MS = 10_000;

type PendingOffer = StudentApplication & { offerId: number };
type OfferPopup = {
  notificationId: number | null;
  application: PendingOffer;
};

let loadRequest: {
  session: number;
  promise: Promise<OfferPopup[]>;
} | null = null;
let confirmation: {
  session: number;
  id: number;
  promise: Promise<void>;
} | null = null;
let confirmedSession: number | null = null;
let confirmedIds = new Set<number>();
let dismissedDemoOfferIds = new Set<number>();

function getConfirmedIds(session: number) {
  if (confirmedSession !== session) {
    confirmedSession = session;
    confirmedIds = new Set();
    dismissedDemoOfferIds = new Set();
  }
  return confirmedIds;
}

function isPendingOffer(
  application: StudentApplication,
): application is PendingOffer {
  return (
    application.status === 'OFFERED' &&
    application.offerStatus === 'PENDING' &&
    Number.isSafeInteger(application.offerId) &&
    application.offerId !== null &&
    application.offerId > 0
  );
}

function loadOnce(session: number) {
  if (loadRequest?.session !== session) {
    const promise = (async (): Promise<OfferPopup[]> => {
      const notifications = IS_DEMO_MODE
        ? []
        : await getEmploymentPopups(session);
      if (getAuthSessionVersion() !== session) return [];
      const offerNotifications = notifications.filter(
        (item) =>
          item.type === 'OFFER_CREATED' &&
          Number.isSafeInteger(item.employmentOfferId) &&
          item.employmentOfferId != null &&
          item.employmentOfferId > 0,
      );
      if (!IS_DEMO_MODE && offerNotifications.length === 0) return [];

      const response = await studentDataSource.getApplications({
        status: 'OFFERED',
      });
      const pending = confirmation;
      if (pending?.session === session) await pending.promise.catch(() => {});
      if (getAuthSessionVersion() !== session) return [];
      const seen = new Set(getConfirmedIds(session));
      const offers = response.applications.filter(isPendingOffer);

      if (IS_DEMO_MODE) {
        return offers
          .filter((offer) => !dismissedDemoOfferIds.has(offer.offerId))
          .map((application) => ({ notificationId: null, application }));
      }

      return offerNotifications.flatMap((notification) => {
        if (seen.has(notification.notificationId)) return [];
        seen.add(notification.notificationId);
        const application = offers.find(
          (offer) =>
            offer.offerId === notification.employmentOfferId &&
            (notification.applicationId == null ||
              offer.applicationId === notification.applicationId),
        );
        return application
          ? [{ notificationId: notification.notificationId, application }]
          : [];
      });
    })().finally(() => {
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
  reloadKey,
}: {
  session: number;
  reloadKey: string;
}) {
  const { t } = useTranslation();
  const [items, setItems] = useState<OfferPopup[]>([]);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const confirmLock = useRef(false);
  const active = useRef(true);

  useEffect(() => {
    let isActive = true;
    let isLoading = false;
    active.current = true;
    const load = async () => {
      if (
        isLoading ||
        getAuthSessionVersion() !== session ||
        (!IS_DEMO_MODE && !getAccessToken())
      )
        return;
      isLoading = true;
      try {
        const result = await loadOnce(session);
        if (isActive && getAuthSessionVersion() === session) setItems(result);
      } catch {
        // A background lookup failure must not open the removed text-only popup.
      } finally {
        isLoading = false;
      }
    };
    void load();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') void load();
    };
    const intervalId = window.setInterval(
      handleVisibilityChange,
      POPUP_POLLING_INTERVAL_MS,
    );
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      isActive = false;
      active.current = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [session, reloadKey]);

  const current = items[0];
  const handleClose = async () => {
    if (!current || confirmLock.current || getAuthSessionVersion() !== session)
      return;
    confirmLock.current = true;
    setConfirming(true);
    setError('');
    try {
      if (IS_DEMO_MODE) dismissedDemoOfferIds.add(current.application.offerId);
      else if (current.notificationId !== null)
        await confirmOnce(session, current.notificationId);
      if (active.current && getAuthSessionVersion() === session)
        setItems((previous) =>
          previous.filter((item) =>
            IS_DEMO_MODE
              ? item.application.offerId !== current.application.offerId
              : item.notificationId !== current.notificationId,
          ),
        );
    } catch {
      if (active.current && getAuthSessionVersion() === session)
        setError(t('matching.offerConfirmError'));
    } finally {
      confirmLock.current = false;
      if (active.current && getAuthSessionVersion() === session)
        setConfirming(false);
    }
  };

  if (!current || getAuthSessionVersion() !== session) return null;
  return (
    <EmploymentOfferModal
      companyName={current.application.workplaceName}
      jobTitle={current.application.jobTitle}
      error={error}
      isConfirming={confirming}
      onClose={() => void handleClose()}
    />
  );
}
