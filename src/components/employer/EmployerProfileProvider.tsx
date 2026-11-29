import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createEmployerProfile as requestEmployerProfileCreation,
  getEmployerProfile,
  updateEmployerProfile as requestEmployerProfileUpdate,
} from '../../api/employers';
import { subscribeToAuthInvalidation } from '../../api/accessToken';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { EmployerProfileContext } from '../../hooks/useEmployerProfile';
import {
  getDemoEmployerProfile,
  getDemoEmployerProfileResponse,
} from '../../mocks/employerDemoData';
import type {
  CreateEmployerProfileRequest,
  EmployerProfile,
  EmployerProfileResponse,
  UpdateEmployerProfileRequest,
} from '../../types/employerProfile';

function cloneProfile(profile: EmployerProfile): EmployerProfile {
  return { ...profile, business: { ...profile.business } };
}

function createEmptyProfile(): EmployerProfile {
  return {
    name: '',
    phone: '',
    email: null,
    position: null,
    business: {
      name: '',
      industry: 'OTHER',
      address: '',
      detailAddress: '',
      registrationNumber: '',
      representativeName: '',
    },
  };
}

function mergeProfileResponse(
  current: EmployerProfile,
  response: EmployerProfileResponse,
): EmployerProfile {
  return {
    ...current,
    name: response.name,
    email: response.email,
    phone: response.phoneNumber,
    position: response.position,
  };
}

function EmployerProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(() =>
    IS_DEMO_MODE ? getDemoEmployerProfile() : createEmptyProfile(),
  );
  const profileRequestRef = useRef<Promise<EmployerProfileResponse> | null>(
    null,
  );
  const loadedProfileRef = useRef<EmployerProfileResponse | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthInvalidation(() => {
      profileRequestRef.current = null;
      loadedProfileRef.current = null;
      setProfile(
        IS_DEMO_MODE ? getDemoEmployerProfile() : createEmptyProfile(),
      );
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const loadProfile = useCallback(() => {
    if (IS_DEMO_MODE) {
      const response = getDemoEmployerProfileResponse();
      loadedProfileRef.current = response;
      setProfile((current) => mergeProfileResponse(current, response));
      return Promise.resolve(response);
    }

    if (loadedProfileRef.current) {
      return Promise.resolve(loadedProfileRef.current);
    }

    if (profileRequestRef.current) {
      return profileRequestRef.current;
    }

    const request = getEmployerProfile()
      .then((response) => {
        loadedProfileRef.current = response;
        setProfile((current) => mergeProfileResponse(current, response));
        return response;
      })
      .finally(() => {
        profileRequestRef.current = null;
      });

    profileRequestRef.current = request;
    return request;
  }, []);

  const saveProfile = useCallback(
    async (request: UpdateEmployerProfileRequest) => {
      if (IS_DEMO_MODE) {
        const current =
          loadedProfileRef.current ?? getDemoEmployerProfileResponse();
        const response: EmployerProfileResponse = {
          ...current,
          ...(request.name !== undefined ? { name: request.name } : {}),
          ...(request.position !== undefined
            ? { position: request.position }
            : {}),
        };
        loadedProfileRef.current = response;
        setProfile((profileValue) =>
          mergeProfileResponse(profileValue, response),
        );
        return response;
      }

      const response = await requestEmployerProfileUpdate(request);
      loadedProfileRef.current = response;
      setProfile((current) => mergeProfileResponse(current, response));
      return response;
    },
    [],
  );

  const createProfile = useCallback(
    async (request: CreateEmployerProfileRequest) => {
      if (IS_DEMO_MODE) {
        const response = {
          ...getDemoEmployerProfileResponse(),
          name: request.name,
          acquisitionChannel: request.acquisitionChannel,
        };
        loadedProfileRef.current = response;
        setProfile((current) => mergeProfileResponse(current, response));
        return response;
      }

      const response = await requestEmployerProfileCreation(request);
      loadedProfileRef.current = response;
      setProfile((current) => mergeProfileResponse(current, response));
      return response;
    },
    [],
  );

  const updateProfile = useCallback((nextProfile: EmployerProfile) => {
    setProfile(cloneProfile(nextProfile));
  }, []);

  const value = useMemo(
    () => ({ profile, loadProfile, createProfile, saveProfile, updateProfile }),
    [createProfile, loadProfile, profile, saveProfile, updateProfile],
  );

  return (
    <EmployerProfileContext.Provider value={value}>
      {children}
    </EmployerProfileContext.Provider>
  );
}

export default EmployerProfileProvider;
