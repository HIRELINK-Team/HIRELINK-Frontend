import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import backIcon from '../../assets/icons/student/documents/back.svg';
import { WorkLocationRadiusMap } from '../../components/student/onboarding/WorkLocationRadiusMap';
import { KakaoAddressSearch } from '../../components/student/onboarding/KakaoAddressSearch';
import locationIcon from '../../assets/icons/student/location.svg';
import searchIcon from '../../assets/icons/student/search.svg';
import type { WorkLocation } from '../../types/workLocation';

type StudentMatchingConditionLocationPageProps = {
  initialLocation: WorkLocation;
  onBack: () => void;
  onSave: (location: WorkLocation) => boolean | Promise<boolean | void> | void;
};

export default function StudentMatchingConditionLocationPage({
  initialLocation,
  onBack,
  onSave,
}: StudentMatchingConditionLocationPageProps) {
  const { t } = useTranslation();
  const [draftLocation, setDraftLocation] =
    useState<WorkLocation>(initialLocation);
  const [isRadiusMapOpen, setIsRadiusMapOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleCurrentLocationClick = () => {
    setSaveError(
      '현재 위치 사용을 위한 동의 절차가 준비되지 않았어요. 주소를 검색해 주세요.',
    );
  };

  const handleSave = async (): Promise<boolean> => {
    if (isSaving) return false;

    setIsSaving(true);
    try {
      const isSaved = await onSave(draftLocation);
      if (isSaved !== true) {
        setSaveError(t('my.matchingConditions.saveError'));
        return false;
      }

      setSaveError('');
      return true;
    } catch {
      setSaveError(t('my.matchingConditions.saveError'));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  if (isRadiusMapOpen) {
    return (
      <WorkLocationRadiusMap
        address={draftLocation.address}
        radius={draftLocation.radius}
        radiusOptions={[100, 500, 1000]}
        errorMessage={saveError}
        isConfirming={isSaving}
        onBack={() => setIsRadiusMapOpen(false)}
        onConfirm={() => {
          void handleSave().then((isSaved) => {
            if (isSaved) setIsRadiusMapOpen(false);
          });
        }}
        onRadiusChange={(radius) => {
          setDraftLocation((currentLocation) => ({
            ...currentLocation,
            radius,
          }));
        }}
      />
    );
  }

  return (
    <main className="relative mx-auto h-[100dvh] max-h-[844px] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] px-6 pt-[clamp(32px,7.2dvh,61px)] pb-5 font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#191F28]">
      <button
        aria-label={t('common.back')}
        className="grid size-8 -ml-[10px] place-items-center border-0 bg-transparent p-0"
        type="button"
        onClick={onBack}
      >
        <img alt="" className="h-4 w-2" src={backIcon} />
      </button>

      <h1 className="m-0 mt-[clamp(24px,4.27dvh,36px)] text-[clamp(22px,3.08dvh,26px)] leading-[1.5] font-semibold">
        {t('my.matchingConditions.chooseLocation')
          .split('\n')
          .map((line, index) => (
            <span key={line}>
              {index > 0 && <br />}
              {line}
            </span>
          ))}
      </h1>

      <label className="mt-[35px] block">
        <span className="block text-[17px] leading-[1.5]">
          {t('my.matchingConditions.address')}
        </span>
        <span className="mt-0 flex h-[58px] items-center border-b border-[#D1D6DB]">
          <img alt="" className="size-[22px] shrink-0" src={searchIcon} />
          <input
            className="h-full min-w-0 flex-1 border-0 bg-transparent pl-[14px] text-[26px] leading-[1.5] font-normal outline-none placeholder:text-[#B0B8C1]"
            placeholder={t('my.matchingConditions.searchAddress')}
            value={draftLocation.address}
            onChange={(event) => {
              setDraftLocation((currentLocation) => ({
                ...currentLocation,
                address: event.target.value,
                latitude:
                  event.target.value === initialLocation.address
                    ? initialLocation.latitude
                    : undefined,
                longitude:
                  event.target.value === initialLocation.address
                    ? initialLocation.longitude
                    : undefined,
              }));
              setSaveError('');
            }}
          />
        </span>
      </label>

      <KakaoAddressSearch
        key={draftLocation.address}
        query={draftLocation.address}
        onSelect={(address, latitude, longitude) => {
          setDraftLocation((current) => ({
            ...current,
            address,
            latitude,
            longitude,
          }));
          setSaveError('');
        }}
      />

      <button
        className="mx-[2px] mt-[15px] flex h-[54px] w-[340px] items-center gap-4 rounded-[15px] border-[0.7px] border-[#B0B8C1] bg-transparent px-[23px] text-left text-[17px] leading-[1.5]"
        type="button"
        onClick={handleCurrentLocationClick}
      >
        <img alt="" className="size-[14px]" src={locationIcon} />
        {t('my.matchingConditions.findCurrent')}
      </button>

      {saveError ? (
        <p aria-live="polite" className="mt-3 text-[14px] text-[#E05260]">
          {saveError}
        </p>
      ) : null}

      <button
        className="absolute right-6 bottom-[clamp(20px,4.38dvh,37px)] left-6 h-[clamp(52px,6.75dvh,57px)] rounded-[15px] border-0 bg-[#00B894] text-[clamp(17px,2.37dvh,20px)] leading-[1.5] font-medium text-[#F5F5F5]"
        type="button"
        disabled={isSaving || !draftLocation.address.trim()}
        onClick={() => setIsRadiusMapOpen(true)}
      >
        {t('my.profile.edit')}
      </button>
    </main>
  );
}
