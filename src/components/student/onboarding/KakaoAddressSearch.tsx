import { useEffect, useRef, useState } from 'react';

import {
  loadKakaoMapsSdk,
  type KakaoAddressResult,
} from '../../../utils/kakaoMaps';

type Result = KakaoAddressResult;

export function KakaoAddressSearch({
  query,
  onSelect,
}: {
  query: string;
  onSelect: (address: string, latitude: number, longitude: number) => void;
}) {
  const [results, setResults] = useState<Result[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastQuery, setLastQuery] = useState(query);
  const sequence = useRef(0);
  if (lastQuery !== query) {
    setLastQuery(query);
    setResults([]);
    setMessage('');
    setLoading(false);
  }
  useEffect(
    () => () => {
      sequence.current += 1;
    },
    [query],
  );
  const search = async () => {
    if (!query.trim() || loading) return;
    const id = ++sequence.current;
    setLoading(true);
    setMessage('');
    try {
      const maps = await loadKakaoMapsSdk();
      const list = await new Promise<Result[]>((resolve, reject) => {
        new maps.services.Geocoder().addressSearch(
          query.trim(),
          (items, status) => {
            if (status === maps.services.Status.OK) resolve(items);
            else if (status === 'ZERO_RESULT') resolve([]);
            else
              reject(new Error('주소 검색에 실패했어요. 다시 시도해 주세요.'));
          },
        );
      });
      if (id !== sequence.current) return;
      setResults(list);
      if (!list.length) setMessage('검색 결과가 없어요. 주소를 확인해 주세요.');
    } catch (error) {
      if (id === sequence.current)
        setMessage(
          error instanceof Error ? error.message : '주소 검색에 실패했어요.',
        );
    } finally {
      if (id === sequence.current) setLoading(false);
    }
  };
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => void search()}
        disabled={loading || !query.trim()}
        className="rounded-lg border border-[#B0B8C1] px-4 py-2 text-sm"
      >
        {loading ? '검색 중...' : '주소 검색'}
      </button>
      {message && (
        <p role="status" className="text-sm text-[#E05260]">
          {message}
        </p>
      )}
      {results.length > 0 && (
        <ul className="max-h-40 overflow-y-auto p-0">
          {results.map((item) => (
            <li
              key={`${item.address_name}-${item.x}-${item.y}`}
              className="list-none"
            >
              <button
                type="button"
                className="w-full border-0 border-b border-solid border-[#D1D6DB] bg-transparent px-2 py-3 text-left text-sm"
                onClick={() => {
                  const latitude = Number(item.y);
                  const longitude = Number(item.x);
                  if (
                    item.x.trim() &&
                    item.y.trim() &&
                    Number.isFinite(latitude) &&
                    Number.isFinite(longitude) &&
                    latitude >= -90 &&
                    latitude <= 90 &&
                    longitude >= -180 &&
                    longitude <= 180
                  ) {
                    onSelect(item.address_name, latitude, longitude);
                    setResults([]);
                  } else setMessage('좌표를 확인할 수 없어요.');
                }}
              >
                {item.address_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
