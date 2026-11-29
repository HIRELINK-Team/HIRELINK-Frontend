export type KakaoAddressResult = { address_name: string; x: string; y: string };
type KakaoMaps = {
  load: (callback: () => void) => void;
  services: {
    Geocoder: new () => {
      coord2Address: (
        longitude: number,
        latitude: number,
        callback: (
          results: Array<{
            address: { address_name: string } | null;
            road_address: { address_name: string } | null;
          }>,
          status: string,
        ) => void,
      ) => void;
      addressSearch: (
        query: string,
        callback: (results: KakaoAddressResult[], status: string) => void,
      ) => void;
    };
    Status: { OK: string };
  };
};
declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}
let sdkPromise: Promise<KakaoMaps> | undefined;
export function loadKakaoMapsSdk(): Promise<KakaoMaps> {
  if (sdkPromise) return sdkPromise;
  const key = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY as string | undefined;
  if (!key) return Promise.reject(new Error('주소 검색 설정이 필요합니다.'));
  sdkPromise = new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = window.setTimeout(
      () => reject(new Error('주소 검색을 불러오지 못했어요.')),
      10000,
    );
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false&libraries=services`;
    script.onload = () => {
      if (!window.kakao?.maps) {
        window.clearTimeout(timeout);
        reject(new Error('주소 검색을 불러오지 못했어요.'));
        return;
      }
      window.kakao.maps.load(() => {
        window.clearTimeout(timeout);
        resolve(window.kakao!.maps);
      });
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error('주소 검색을 불러오지 못했어요.'));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    sdkPromise = undefined;
    throw error;
  });
  return sdkPromise;
}
