import { useEffect, useRef, useState } from 'react';
import {
  getLocationConsent,
  updateMyTermAgreements,
} from '../../../api/student/termAgreements';
import { loadKakaoMapsSdk } from '../../../utils/kakaoMaps';
import { LocationServiceTermsPage } from './LocationServiceTermsPage';
import type { LocationConsentResponse } from '../../../types/termAgreement';
import locationIcon from '../../../assets/icons/student/location.svg';

const LOCATION_TERMS_VERSION = 'v1';

export function CurrentLocationButton({
  onLocation,
}: {
  onLocation: (address: string, latitude: number, longitude: number) => void;
}) {
  const [consent, setConsent] = useState<LocationConsentResponse | null>(null);
  const [showTerms, setShowTerms] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const locate = async () => {
    if (!window.isSecureContext || !navigator.geolocation)
      throw new Error(
        '현재 위치를 사용할 수 없는 환경이에요. 주소를 직접 검색해 주세요.',
      );
    const position = await new Promise<GeolocationPosition>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }),
    );
    if (!active.current) return;
    const { latitude, longitude } = position.coords;
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      throw new Error('현재 위치 좌표를 확인할 수 없어요.');
    const maps = await loadKakaoMapsSdk();
    const address = await new Promise<string>((resolve, reject) => {
      new maps.services.Geocoder().coord2Address(
        longitude,
        latitude,
        (results, status) => {
          const name =
            results[0]?.road_address?.address_name ||
            results[0]?.address?.address_name;
          if (status === maps.services.Status.OK && name) resolve(name);
          else
            reject(
              new Error(
                '현재 위치의 주소를 확인할 수 없어요. 주소를 직접 검색해 주세요.',
              ),
            );
        },
      );
    });
    if (active.current) onLocation(address, latitude, longitude);
  };

  const run = async (action: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      if (!active.current) return;
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        typeof err.code === 'number'
      ) {
        setError(
          err.code === 1
            ? '위치 권한이 거부되었어요. 브라우저 설정을 확인해 주세요.'
            : err.code === 3
              ? '위치 확인 시간이 초과되었어요. 다시 시도해 주세요.'
              : '현재 위치를 확인할 수 없어요.',
        );
      } else
        setError(
          err instanceof Error && err.message
            ? err.message
            : '위치 정보를 처리하지 못했어요. 다시 시도해 주세요.',
        );
    } finally {
      working.current = false;
      if (active.current) setBusy(false);
    }
  };

  const start = () =>
    void run(async () => {
      const response = await getLocationConsent();
      if (!active.current) return;
      if (response.isAgreed) await locate();
      else {
        setChecked(false);
        setConsent(response);
      }
    });
  const agree = () =>
    void run(async () => {
      if (!consent || !checked) return;
      if (consent.currentVersion !== LOCATION_TERMS_VERSION)
        throw new Error(
          '위치 약관 버전을 확인할 수 없어요. 다시 시도해 주세요.',
        );
      const response = await updateMyTermAgreements({
        agreements: [
          {
            termTypeId: consent.termTypeId,
            version: LOCATION_TERMS_VERSION,
            isAgreed: true,
          },
        ],
      });
      if (!active.current) return;
      if (
        !response.agreements.some(
          (item) =>
            item.termTypeId === consent.termTypeId &&
            item.isAgreed &&
            item.agreedVersion === LOCATION_TERMS_VERSION,
        )
      )
        throw new Error('위치 약관 동의를 확인할 수 없어요.');
      setConsent(null);
      await locate();
    });

  if (showTerms)
    return (
      <div className="fixed inset-0 z-50 bg-[#F5F5F5]">
        <LocationServiceTermsPage onBack={() => setShowTerms(false)} />
      </div>
    );
  return (
    <>
      <button
        className="mt-[15px] flex h-[54px] w-full items-center gap-4 rounded-[15px] border-[0.7px] border-[#B0B8C1] bg-transparent px-[23px] text-left text-[17px]"
        type="button"
        onClick={start}
        disabled={busy}
      >
        <img alt="" className="h-[14px] w-[14px]" src={locationIcon} />
        {busy ? '위치 확인 중...' : '현재 위치로 찾기'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-[#E05260]">
          {error}
        </p>
      )}
      {consent && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="위치기반 서비스 이용약관 동의"
            className="w-full max-w-[430px] rounded-t-[24px] bg-white p-6"
          >
            <h2 className="text-lg font-semibold">
              위치기반 서비스 이용약관 동의
            </h2>
            <p className="text-sm">
              현재 위치를 사용해 주소를 찾습니다. 동의하지 않아도 주소를 직접
              검색할 수 있어요.
            </p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) => setChecked(event.target.checked)}
              />
              위치기반 서비스 이용약관 동의
            </label>
            <button
              type="button"
              className="mt-3 underline"
              onClick={() => setShowTerms(true)}
            >
              약관 보기
            </button>
            <button
              type="button"
              className="mt-4 h-12 w-full rounded-xl bg-[#00B894] text-white disabled:bg-[#B0B8C1]"
              disabled={!checked || busy}
              onClick={agree}
            >
              동의하고 현재 위치 찾기
            </button>
            <button
              type="button"
              className="mt-2 h-12 w-full rounded-xl bg-[#B8EBDD]"
              disabled={busy}
              onClick={() => setConsent(null)}
            >
              직접 선택할래요
            </button>
            {error && (
              <p role="alert" className="text-sm text-[#E05260]">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
