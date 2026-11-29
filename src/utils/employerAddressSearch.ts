import { IS_DEMO_MODE } from '../config/demoMode';
import { EMPLOYER_ADDRESS_MOCKS } from '../data/employerProfileData';
import type { EmployerAddress } from '../types/employerProfile';
import { loadKakaoMapsSdk, type KakaoAddressResult } from './kakaoMaps';

export function mapEmployerAddress(
  result: KakaoAddressResult,
): EmployerAddress {
  const latitude = Number(result.y);
  const longitude = Number(result.x);
  const roadAddress =
    result.road_address?.address_name ||
    result.address?.address_name ||
    result.address_name;
  if (
    !result.x.trim() ||
    !result.y.trim() ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    !roadAddress
  ) {
    throw new Error(
      '주소의 좌표를 확인할 수 없어요. 다른 주소로 검색해 주세요.',
    );
  }
  return {
    id: `${result.x}:${result.y}:${roadAddress}`,
    roadAddress,
    lotAddress: result.address?.address_name || result.address_name,
    postalCode: result.road_address?.zone_no ?? '',
    latitude: Number(latitude.toFixed(7)),
    longitude: Number(longitude.toFixed(7)),
  };
}

export async function searchEmployerAddresses(
  query: string,
): Promise<EmployerAddress[]> {
  const keyword = query.trim();
  if (IS_DEMO_MODE) {
    return EMPLOYER_ADDRESS_MOCKS.filter((address) =>
      `${address.roadAddress} ${address.lotAddress} ${address.postalCode}`
        .toLowerCase()
        .includes(keyword.toLowerCase()),
    );
  }
  if (!keyword) return [];
  const maps = await loadKakaoMapsSdk();
  if (!maps.services?.Geocoder)
    throw new Error('주소 검색을 불러오지 못했어요. 다시 시도해 주세요.');
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () =>
        reject(
          new Error('주소 검색 응답이 늦어지고 있어요. 다시 시도해 주세요.'),
        ),
      10000,
    );
    new maps.services.Geocoder().addressSearch(keyword, (results, status) => {
      window.clearTimeout(timeout);
      if (status === 'ZERO_RESULT') {
        resolve([]);
      } else if (status !== maps.services.Status.OK) {
        reject(new Error('주소 검색에 실패했어요. 다시 시도해 주세요.'));
      } else {
        try {
          resolve(results.map(mapEmployerAddress));
        } catch (error: unknown) {
          reject(error);
        }
      }
    });
  });
}
