import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import pinIcon from '../../../assets/icons/student/matching/pin.svg';
import {
  loadKakaoMapsSdk,
  type KakaoMap,
  type KakaoMarker,
} from '../../../utils/kakaoMaps';

type RecommendedJobMapProps = {
  address: string;
  latitude?: number;
  longitude?: number;
};

function getValidCoordinates(latitude: unknown, longitude: unknown) {
  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return { latitude, longitude };
}

export function RecommendedJobMap({
  address,
  latitude,
  longitude,
}: RecommendedJobMapProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<KakaoMap | null>(null);
  const locationKey = JSON.stringify([latitude, longitude, address]);
  const [mapState, setMapState] = useState<{
    locationKey: string;
    status: 'ready' | 'error';
  } | null>(null);
  const status =
    mapState?.locationKey === locationKey ? mapState.status : 'loading';

  useEffect(() => {
    let isActive = true;
    let observer: ResizeObserver | undefined;
    let geocodingTimeout: number | undefined;
    let marker: KakaoMarker | undefined;

    async function renderMap() {
      try {
        const maps = await loadKakaoMapsSdk();
        if (!isActive) return;

        let coordinates = getValidCoordinates(latitude, longitude);
        if (!coordinates && address.trim()) {
          coordinates = await new Promise<
            ReturnType<typeof getValidCoordinates>
          >((resolve) => {
            geocodingTimeout = window.setTimeout(() => resolve(null), 10000);
            new maps.services.Geocoder().addressSearch(
              address.trim(),
              (results, resultStatus) => {
                window.clearTimeout(geocodingTimeout);
                const result =
                  resultStatus === maps.services.Status.OK
                    ? results[0]
                    : undefined;
                resolve(
                  result?.x?.trim() && result.y?.trim()
                    ? getValidCoordinates(Number(result.y), Number(result.x))
                    : null,
                );
              },
            );
          });
        }

        if (!isActive || !containerRef.current) return;
        if (!coordinates) throw new Error('Map coordinates unavailable');

        const center = new maps.LatLng(
          coordinates.latitude,
          coordinates.longitude,
        );
        if (!mapRef.current) {
          // Kakao Map enables dragging and zooming by default.
          mapRef.current = new maps.Map(containerRef.current, {
            center,
            level: 3,
          });
        }
        const map = mapRef.current;
        map.relayout();
        map.setCenter(center);
        // Display the SVG at half size, anchoring its tip rather than the padded canvas bottom.
        const markerImage = new maps.MarkerImage(
          pinIcon,
          new maps.Size(45.5, 59.5),
          { offset: new maps.Point(22.75, 50.5) },
        );
        marker = new maps.Marker({ position: center, image: markerImage });
        marker.setMap(map);
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(() => {
            if (!isActive) return;
            const currentCenter = map.getCenter();
            map.relayout();
            map.setCenter(currentCenter);
          });
          observer.observe(containerRef.current);
        }
        setMapState({ locationKey, status: 'ready' });
      } catch {
        if (isActive) setMapState({ locationKey, status: 'error' });
      }
    }

    void renderMap();
    return () => {
      isActive = false;
      observer?.disconnect();
      marker?.setMap(null);
      window.clearTimeout(geocodingTimeout);
    };
  }, [address, latitude, longitude, locationKey]);

  return (
    <div className="relative isolate h-full w-full">
      <div
        ref={containerRef}
        role="region"
        aria-label={t('matching.nearbyMap')}
        className="absolute inset-0"
      />
      {status !== 'ready' && (
        <div
          role="status"
          className="absolute inset-0 z-[1] flex items-center justify-center bg-[#F5F5F5] px-6 text-center text-[15px] text-[#909597]"
        >
          {t(
            status === 'error'
              ? 'workLocation.mapLoadError'
              : 'workLocation.mapLoading',
          )}
        </div>
      )}
    </div>
  );
}
