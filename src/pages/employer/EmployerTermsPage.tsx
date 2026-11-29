import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getMyTermAgreements } from '../../api/student/termAgreements';
import { getApiErrorResponse } from '../../api/errors';
import { IS_DEMO_MODE } from '../../config/demoMode';
import type { TermOverview } from '../../types/termAgreement';
import { getEmployerTermContentId } from '../../utils/employerSocialTerms';
import { EMPLOYER_TERM_CONTENT } from '../../data/employerTerms';
import { EMPLOYER_TERM_BOXES } from '../../data/employerTermBoxes';

export const EMPLOYER_TERMS = [
  { id: 'service', label: '서비스 이용약관' },
  { id: 'collection', label: '개인정보 수집·이용 동의' },
  { id: 'marketing', label: '마케팅 정보 수신 동의' },
  { id: 'third-party', label: '제3자 제공 동의' },
  { id: 'privacy', label: '개인정보 처리방침' },
] as const;

function useEmployerTermAgreements() {
  const [terms, setTerms] = useState<TermOverview[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (IS_DEMO_MODE) return;
    let isActive = true;
    void getMyTermAgreements()
      .then((response) => {
        if (isActive) setTerms(response.terms);
      })
      .catch((error: unknown) => {
        if (isActive)
          setError(
            getApiErrorResponse(error)?.message ??
              '약관 동의 정보를 불러오지 못했어요.',
          );
      });
    return () => {
      isActive = false;
    };
  }, []);
  return { terms, error };
}

function findAgreement(terms: TermOverview[], contentId: string) {
  return terms.find(
    (term) =>
      !term.termTypeName.includes('위치') &&
      getEmployerTermContentId(term.termTypeName) === contentId,
  );
}

function AgreementStatus({ agreement }: { agreement?: TermOverview }) {
  if (!agreement) return null;
  return (
    <span
      className="ml-3 text-xs text-[#707577]"
      data-term-type-id={agreement.termTypeId}
    >
      {agreement.isAgreed ? '동의' : '미동의'} · 현재{' '}
      {agreement.currentVersion ?? '버전 미설정'} · 동의 버전{' '}
      {agreement.agreedVersion ?? '미기록'}
    </span>
  );
}

export function EmployerTermContent({ termId }: { termId: string }) {
  const paragraphs = EMPLOYER_TERM_CONTENT[termId];
  if (!paragraphs) return <p>약관 본문을 찾을 수 없어요.</p>;
  const boxStarts = new Map(
    (EMPLOYER_TERM_BOXES[termId] ?? []).map((box) => [box.start, box]),
  );
  const content: React.ReactNode[] = [];
  for (let index = 0; index < paragraphs.length; index++) {
    const paragraph = paragraphs[index];
    const box = boxStarts.get(index);
    if (
      box &&
      paragraph.text === box.first &&
      index + box.count <= paragraphs.length
    ) {
      content.push(
        <div
          key={index}
          className="space-y-1.5 rounded-xl bg-[#f5f5f5] px-4 py-3"
        >
          {paragraphs.slice(index, index + box.count).map((item, itemIndex) => (
            <p
              key={itemIndex}
              className="whitespace-pre-wrap break-keep text-sm leading-[1.25] text-[#707577]"
            >
              {item.text}
            </p>
          ))}
        </div>,
      );
      index += box.count - 1;
    } else if (paragraph.heading) {
      content.push(
        <h2
          key={index}
          className={`${index === 0 ? 'text-[22px]' : 'pt-5 text-lg'} font-medium text-[#1d1f20]`}
        >
          {paragraph.text}
        </h2>,
      );
    } else {
      content.push(
        <p
          key={index}
          className="whitespace-pre-wrap break-keep text-base leading-[1.25] text-[#55595b]"
        >
          {paragraph.text}
        </p>,
      );
    }
  }
  return <div className="space-y-3">{content}</div>;
}

export function EmployerTermsPage() {
  const { terms, error } = useEmployerTermAgreements();
  return (
    <div className="mx-auto w-full max-w-[640px] pt-[45px] pb-16">
      <h1 className="text-[28px] font-semibold text-[#1d1f20]">
        약관 및 개인정보
      </h1>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#e11e1e]">
          {error}
        </p>
      )}
      <h2 className="mt-10 text-sm text-[#707577]">약관 및 정책</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-[#e6e8e9] bg-white">
        {EMPLOYER_TERMS.map((term) => (
          <Link
            key={term.id}
            to={`/employer/settings/terms/${term.id}`}
            className="flex h-14 items-center justify-between border-b border-[#f3f4f4] px-6 text-base last:border-0 hover:bg-[#fafafa]"
          >
            <span>
              {term.label}
              <AgreementStatus agreement={findAgreement(terms, term.id)} />
            </span>
            <span aria-hidden="true" className="text-xl text-[#b3b8b9]">
              ›
            </span>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm text-[#707577]">
        하이어링크는 관련 법령에 따라 개인정보를 안전하게 관리하고 있어요.
      </p>
    </div>
  );
}

export function EmployerTermDetailPage() {
  const { termId } = useParams();
  const { terms, error } = useEmployerTermAgreements();
  const term = EMPLOYER_TERMS.find((item) => item.id === termId);
  return (
    <div className="mx-auto w-full max-w-[640px] pt-[45px] pb-16">
      <h1 className="text-[28px] font-semibold text-[#1d1f20]">
        {term?.label ?? '약관을 찾을 수 없어요'}
      </h1>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#e11e1e]">
          {error}
        </p>
      )}
      {term && <AgreementStatus agreement={findAgreement(terms, term.id)} />}
      <section className="mt-8 rounded-xl border border-[#e6e8e9] bg-white p-8">
        {term ? (
          <EmployerTermContent termId={term.id} />
        ) : (
          '약관 목록에서 다시 선택해 주세요.'
        )}
      </section>
      <Link
        to="/employer/settings/terms"
        className="mt-6 inline-block text-sm text-[#007a63]"
      >
        약관 목록으로
      </Link>
    </div>
  );
}
