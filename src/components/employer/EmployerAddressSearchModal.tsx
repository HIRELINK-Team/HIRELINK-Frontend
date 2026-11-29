import { useEffect, useRef, useState } from 'react';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { searchEmployerAddresses } from '../../utils/employerAddressSearch';
import type { EmployerAddress } from '../../types/employerProfile';

interface EmployerAddressSearchModalProps {
  onClose: () => void;
  onSelect: (address: EmployerAddress) => void;
}

function EmployerAddressSearchModal({
  onClose,
  onSelect,
}: EmployerAddressSearchModalProps) {
  const [query, setQuery] = useState('');
  const [filteredAddresses, setFilteredAddresses] = useState<EmployerAddress[]>(
    [],
  );
  const [isSearching, setIsSearching] = useState(false);
  const [message, setMessage] = useState('검색할 주소를 입력해 주세요.');
  const searchRequestRef = useRef(0);

  useEffect(() => {
    let active = true;
    if (IS_DEMO_MODE) {
      void searchEmployerAddresses('').then((results) => {
        if (active) setFilteredAddresses(results);
      });
    }
    return () => {
      active = false;
      searchRequestRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const request = ++searchRequestRef.current;
    setFilteredAddresses([]);
    if (!query.trim() && !IS_DEMO_MODE) {
      setMessage('검색할 주소를 입력해 주세요.');
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    setMessage('주소를 검색하는 중이에요.');
    try {
      const results = await searchEmployerAddresses(query);
      if (request !== searchRequestRef.current) return;
      setFilteredAddresses(results);
      setMessage(
        results.length ? '' : '검색 결과가 없어요. 주소를 확인해 주세요.',
      );
    } catch (error: unknown) {
      if (request === searchRequestRef.current) {
        setMessage(
          error instanceof Error
            ? error.message
            : '주소 검색에 실패했어요. 다시 시도해 주세요.',
        );
      }
    } finally {
      if (request === searchRequestRef.current) setIsSearching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="address-search-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[510px] rounded-2xl bg-white p-10 shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
        <div className="flex items-center justify-between">
          <h2
            id="address-search-title"
            className="text-xl font-semibold text-[#1d1f20]"
          >
            주소 검색
          </h2>
          <button
            type="button"
            aria-label="주소 검색 닫기"
            onClick={onClose}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-[#70737c] transition-colors hover:bg-[#f4f4f5] hover:text-[#171719]"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
              <path
                d="m6 6 12 12M18 6 6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
        <form className="mt-6 flex gap-2" onSubmit={handleSearch}>
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(event) => {
              searchRequestRef.current += 1;
              setQuery(event.target.value);
              setFilteredAddresses([]);
              setIsSearching(false);
              setMessage('검색할 주소를 입력해 주세요.');
            }}
            placeholder="예) 월드컵북로, 상도로 369"
            aria-label="주소 검색어"
            className="h-12 min-w-0 flex-1 rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-4 text-base text-[#171719] outline-none transition-colors placeholder:text-[#8b95a1] focus:border-[#00b894] focus:ring-2 focus:ring-[#00b894]/10"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="h-12 w-24 shrink-0 cursor-pointer rounded-xl border border-[rgba(112,115,124,0.32)] bg-white text-sm font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
          >
            검색
          </button>
        </form>

        <div
          className="mt-4 max-h-[320px] overflow-y-auto"
          aria-live="polite"
          aria-busy={isSearching}
        >
          {filteredAddresses.length > 0 ? (
            <ul className="space-y-2">
              {filteredAddresses.map((address) => (
                <li
                  key={address.id}
                  className="flex items-center gap-5 rounded-xl border border-[rgba(112,115,124,0.16)] px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium text-[#171719]">
                      {address.roadAddress}
                    </p>
                    <p className="mt-1 text-sm text-[#70737c]">
                      {address.lotAddress}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelect(address)}
                    className="h-9 w-20 shrink-0 cursor-pointer rounded-lg border border-[rgba(112,115,124,0.32)] bg-white text-sm font-medium text-[#171719] transition-colors hover:bg-[#f4f4f5]"
                  >
                    선택
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-[#70737c]">
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default EmployerAddressSearchModal;
