export type KakaoAddressResult = {
  address_name: string;
  x: string;
  y: string;
  address?: { address_name: string } | null;
  road_address?: { address_name: string; zone_no?: string } | null;
};
export type KakaoLatLng = {
  getLat: () => number;
  getLng: () => number;
};

export type KakaoMap = {
  getCenter: () => KakaoLatLng;
  setCenter: (center: KakaoLatLng) => void;
  setLevel: (level: number) => void;
  relayout: () => void;
};

export type KakaoCircle = {
  setMap: (map: KakaoMap | null) => void;
  setPosition: (position: KakaoLatLng) => void;
  setRadius: (radius: number) => void;
};

export type KakaoMarker = {
  setMap: (map: KakaoMap | null) => void;
  setPosition: (position: KakaoLatLng) => void;
};

type KakaoSize = { width: number; height: number };
type KakaoPoint = { x: number; y: number };
// MarkerImage exposes no public methods; pass its SDK instance through unchanged.
type KakaoMarkerImage = object;

type KakaoMaps = {
  load: (callback: () => void) => void;
  LatLng: new (latitude: number, longitude: number) => KakaoLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => KakaoMap;
  Size: new (width: number, height: number) => KakaoSize;
  Point: new (x: number, y: number) => KakaoPoint;
  MarkerImage: new (
    src: string,
    size: KakaoSize,
    options?: { offset: KakaoPoint },
  ) => KakaoMarkerImage;
  Marker: new (options: {
    position: KakaoLatLng;
    image?: KakaoMarkerImage;
  }) => KakaoMarker;
  Circle: new (options: {
    map: KakaoMap;
    center: KakaoLatLng;
    radius: number;
    strokeWeight: number;
    strokeColor: string;
    strokeOpacity: number;
    fillColor: string;
    fillOpacity: number;
  }) => KakaoCircle;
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
  if (window.kakao?.maps.services?.Geocoder) {
    return Promise.resolve(window.kakao.maps);
  }
  if (sdkPromise) return sdkPromise;
  const key = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY?.trim();
  if (!key) return Promise.reject(new Error('주소 검색 설정이 필요합니다.'));
  sdkPromise = new Promise<KakaoMaps>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="dapi.kakao.com/v2/maps/sdk.js"]',
    );
    const script = existing ?? document.createElement('script');
    const cleanup = () => {
      window.clearTimeout(timeout);
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleError);
    };
    const handleError = () => {
      cleanup();
      if (!existing) script.remove();
      reject(new Error('주소 검색을 불러오지 못했어요.'));
    };
    const handleLoad = () => {
      const maps = window.kakao?.maps;
      if (!maps?.load) {
        handleError();
        return;
      }
      maps.load(() => {
        if (!maps.services?.Geocoder) {
          handleError();
          return;
        }
        cleanup();
        resolve(maps);
      });
    };
    const timeout = window.setTimeout(handleError, 10000);
    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);
    if (window.kakao?.maps.load) {
      handleLoad();
    } else if (!existing) {
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false&libraries=services`;
      document.head.appendChild(script);
    }
  }).catch((error: unknown) => {
    sdkPromise = undefined;
    throw error;
  });
  return sdkPromise;
}
