import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { subscribeToAuthInvalidation } from '../../api/accessToken';
import {
  createEmploymentOffer,
  getEmployerApplicationDetail,
  getEmployerApplications,
  rejectEmployerApplication,
} from '../../api/applications';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { EmployerApplicantsContext } from '../../hooks/useEmployerApplicants';
import {
  getDemoApplicationDetail,
  getDemoApplicationList,
} from '../../mocks/employerDemoData';
import type {
  CreateEmploymentOfferResponse,
  EmployerApplicationDetailResponse,
  EmployerApplicationListResponse,
  RejectApplicationResponse,
} from '../../types/application';

function EmployerApplicantsProvider({ children }: { children: ReactNode }) {
  const [applicationLists, setApplicationLists] = useState<
    Record<number, EmployerApplicationListResponse>
  >({});
  const [applicationDetails, setApplicationDetails] = useState<
    Record<number, EmployerApplicationDetailResponse>
  >({});
  const [mutatingApplicationIds, setMutatingApplicationIds] = useState<
    number[]
  >([]);
  const applicationListsRef = useRef<
    Record<number, EmployerApplicationListResponse>
  >({});
  const applicationDetailsRef = useRef<
    Record<number, EmployerApplicationDetailResponse>
  >({});
  const listRequestRef = useRef(
    new Map<number, Promise<EmployerApplicationListResponse>>(),
  );
  const detailRequestRef = useRef(
    new Map<number, Promise<EmployerApplicationDetailResponse>>(),
  );
  const rejectRequestRef = useRef(
    new Map<number, Promise<RejectApplicationResponse>>(),
  );
  const offerRequestRef = useRef(
    new Map<number, Promise<CreateEmploymentOfferResponse>>(),
  );

  useEffect(() => {
    const unsubscribe = subscribeToAuthInvalidation(() => {
      applicationListsRef.current = {};
      applicationDetailsRef.current = {};
      listRequestRef.current.clear();
      detailRequestRef.current.clear();
      rejectRequestRef.current.clear();
      offerRequestRef.current.clear();
      setApplicationLists({});
      setApplicationDetails({});
      setMutatingApplicationIds([]);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const setApplicationList = useCallback(
    (jobPostingId: number, response: EmployerApplicationListResponse) => {
      const nextLists = {
        ...applicationListsRef.current,
        [jobPostingId]: response,
      };
      applicationListsRef.current = nextLists;
      setApplicationLists(nextLists);
      // Polling으로 받은 서버 상태를 이미 열어본 상세 캐시에도 반영합니다.
      const nextDetails = { ...applicationDetailsRef.current };
      let detailsChanged = false;
      for (const item of response.applications) {
        const detail = nextDetails[item.applicationId];
        if (!detail) continue;
        nextDetails[item.applicationId] = {
          ...detail,
          status: item.status,
          employerResponseDeadline: item.employerResponseDeadline,
          desiredStartDate: item.desiredStartDate,
          studentDataMasked: item.studentDataMasked,
          ...(item.studentDataMasked ? { applicant: null, matchResult: null } : {}),
        };
        detailsChanged = true;
      }
      if (detailsChanged) {
        applicationDetailsRef.current = nextDetails;
        setApplicationDetails(nextDetails);
      }
    },
    [],
  );

  const setApplicationDetail = useCallback(
    (applicationId: number, detail: EmployerApplicationDetailResponse) => {
      const nextDetails = {
        ...applicationDetailsRef.current,
        [applicationId]: detail,
      };
      applicationDetailsRef.current = nextDetails;
      setApplicationDetails(nextDetails);
    },
    [],
  );

  const loadApplicationList = useCallback(
    (jobPostingId: number, force = false) => {
      const cached = applicationListsRef.current[jobPostingId];
      if ((!force || IS_DEMO_MODE) && cached) return Promise.resolve(cached);
      const pending = listRequestRef.current.get(jobPostingId);
      if (pending) return pending;

      const demoList = IS_DEMO_MODE
        ? getDemoApplicationList(jobPostingId)
        : undefined;
      const request = (
        IS_DEMO_MODE
          ? demoList
            ? Promise.resolve(demoList)
            : Promise.resolve({
                jobPostingId,
                capacity: 0,
                occupiedCount: 0,
                waitingResponseCount: 0,
                offeredCount: 0,
                completedCount: 0,
                applications: [],
              })
          : getEmployerApplications(jobPostingId)
      )
        .then((response) => {
          setApplicationList(jobPostingId, response);
          return response;
        })
        .finally(() => {
          listRequestRef.current.delete(jobPostingId);
        });
      listRequestRef.current.set(jobPostingId, request);
      return request;
    },
    [setApplicationList],
  );

  const loadApplicationDetail = useCallback(
    (applicationId: number, force = false) => {
      const cached = applicationDetailsRef.current[applicationId];
      if ((!force || IS_DEMO_MODE) && cached) return Promise.resolve(cached);
      const pending = detailRequestRef.current.get(applicationId);
      if (pending) return pending;

      const demoDetail = IS_DEMO_MODE
        ? getDemoApplicationDetail(applicationId)
        : undefined;
      const request = (
        IS_DEMO_MODE
          ? demoDetail
            ? Promise.resolve(demoDetail)
            : Promise.reject(new Error('Demo application not found'))
          : getEmployerApplicationDetail(applicationId)
      )
        .then((detail) => {
          setApplicationDetail(applicationId, detail);
          return detail;
        })
        .finally(() => {
          detailRequestRef.current.delete(applicationId);
        });
      detailRequestRef.current.set(applicationId, request);
      return request;
    },
    [setApplicationDetail],
  );

  const setMutationPending = useCallback(
    (applicationId: number, isPending: boolean) => {
      setMutatingApplicationIds((current) =>
        isPending
          ? [...new Set([...current, applicationId])]
          : current.filter((id) => id !== applicationId),
      );
    },
    [],
  );

  const rejectApplication = useCallback(
    (applicationId: number, jobPostingId: number) => {
      const pending = rejectRequestRef.current.get(applicationId);
      if (pending) return pending;

      setMutationPending(applicationId, true);
      const request = (
        IS_DEMO_MODE
          ? Promise.resolve<RejectApplicationResponse>({
              applicationId,
              status: 'ENDED',
              endReason: 'EMPLOYER_REJECTED',
              endedAt: new Date().toISOString(),
            })
          : rejectEmployerApplication(applicationId)
      )
        .then((response) => {
          const currentList = applicationListsRef.current[jobPostingId];
          if (currentList) {
            const rejected = currentList.applications.find(
              (application) => application.applicationId === applicationId,
            );
            setApplicationList(jobPostingId, {
              ...currentList,
              occupiedCount:
                rejected?.status === 'WAITING_RESPONSE'
                  ? Math.max(0, currentList.occupiedCount - 1)
                  : currentList.occupiedCount,
              waitingResponseCount:
                rejected?.status === 'WAITING_RESPONSE'
                  ? Math.max(0, currentList.waitingResponseCount - 1)
                  : currentList.waitingResponseCount,
              applications: currentList.applications.filter(
                (application) => application.applicationId !== applicationId,
              ),
            });
          }

          const currentDetail = applicationDetailsRef.current[applicationId];
          if (currentDetail) {
            setApplicationDetail(applicationId, {
              ...currentDetail,
              status: response.status,
            });
          }
          if (!IS_DEMO_MODE) {
            void loadApplicationList(jobPostingId, true).catch(() => undefined);
          }
          return response;
        })
        .finally(() => {
          rejectRequestRef.current.delete(applicationId);
          setMutationPending(applicationId, false);
        });
      rejectRequestRef.current.set(applicationId, request);
      return request;
    },
    [
      loadApplicationList,
      setApplicationDetail,
      setApplicationList,
      setMutationPending,
    ],
  );

  const offerApplication = useCallback(
    (applicationId: number, jobPostingId: number) => {
      const pending = offerRequestRef.current.get(applicationId);
      if (pending) return pending;

      setMutationPending(applicationId, true);
      const request = (
        IS_DEMO_MODE
          ? Promise.resolve<CreateEmploymentOfferResponse>({
              offerId: applicationId + 1000,
              applicationId,
              offerStatus: 'PENDING',
              applicationStatus: 'OFFERED',
              offeredAt: new Date().toISOString(),
              studentResponseDeadline: '2026-12-31T23:59:59+09:00',
            })
          : createEmploymentOffer(applicationId)
      )
        .then((response) => {
          const currentList = applicationListsRef.current[jobPostingId];
          if (currentList) {
            setApplicationList(jobPostingId, {
              ...currentList,
              waitingResponseCount: Math.max(
                0,
                currentList.waitingResponseCount - 1,
              ),
              offeredCount: currentList.offeredCount + 1,
              applications: currentList.applications.map((application) =>
                application.applicationId === applicationId
                  ? {
                      ...application,
                      status: response.applicationStatus,
                      employerResponseDeadline: null,
                      offerId: response.offerId,
                      studentResponseDeadline: response.studentResponseDeadline,
                    }
                  : application,
              ),
            });
          }

          const currentDetail = applicationDetailsRef.current[applicationId];
          if (currentDetail) {
            setApplicationDetail(applicationId, {
              ...currentDetail,
              status: response.applicationStatus,
            });
          }
          if (!IS_DEMO_MODE) {
            void loadApplicationList(jobPostingId, true).catch(() => undefined);
          }
          return response;
        })
        .finally(() => {
          offerRequestRef.current.delete(applicationId);
          setMutationPending(applicationId, false);
        });
      offerRequestRef.current.set(applicationId, request);
      return request;
    },
    [
      loadApplicationList,
      setApplicationDetail,
      setApplicationList,
      setMutationPending,
    ],
  );

  const value = useMemo(
    () => ({
      applicationLists,
      applicationDetails,
      mutatingApplicationIds,
      loadApplicationList,
      loadApplicationDetail,
      rejectApplication,
      offerApplication,
    }),
    [
      applicationDetails,
      applicationLists,
      loadApplicationDetail,
      loadApplicationList,
      mutatingApplicationIds,
      offerApplication,
      rejectApplication,
    ],
  );

  return (
    <EmployerApplicantsContext.Provider value={value}>
      {children}
    </EmployerApplicantsContext.Provider>
  );
}

export default EmployerApplicantsProvider;
