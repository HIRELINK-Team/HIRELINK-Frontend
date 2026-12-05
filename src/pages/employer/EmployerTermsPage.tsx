import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { EMPLOYER_TERM_CONTENT } from '../../data/employerTerms';
import { EMPLOYER_TERM_BOXES } from '../../data/employerTermBoxes';

export const EMPLOYER_TERMS = [
  { id: 'service', label: '서비스 이용약관' },
  { id: 'collection', label: '개인정보 수집·이용 동의' },
  { id: 'marketing', label: '마케팅 정보 수신 동의' },
  { id: 'third-party', label: '제3자 제공 동의' },
  { id: 'privacy', label: '개인정보 처리방침' },
] as const;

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
  return (
    <div className="mx-auto w-full max-w-[640px] pt-[45px] pb-16">
      <EmployerTermsHeader
        title="약관 및 개인정보"
        backTo="/employer/settings"
      />
      <h2 className="mt-10 text-sm text-[#707577]">약관 및 정책</h2>
      <div className="mt-3 overflow-hidden rounded-xl border border-[#e6e8e9] bg-white">
        {EMPLOYER_TERMS.map((term) => (
          <Link
            key={term.id}
            to={`/employer/settings/terms/${term.id}`}
            className="flex h-14 items-center justify-between border-b border-[#f3f4f4] px-6 text-base last:border-0 hover:bg-[#fafafa]"
          >
            <span>{term.label}</span>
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

function EmployerTermsHeader({
  title,
  backTo,
}: {
  title: string;
  backTo: string;
}) {
  const { t } = useTranslation();
  return (
    <header className="flex items-center justify-between gap-6">
      <h1 className="min-w-0 text-[28px] leading-[1.25] font-semibold text-[#1d1f20]">
        {title}
      </h1>
      <Link
        to={backTo}
        className="flex h-12 w-40 shrink-0 items-center justify-center rounded-xl bg-[#00b894] text-base leading-[1.25] font-medium tracking-[-0.32px] text-white transition-colors hover:bg-[#00a886] active:bg-[#00997a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007a63]"
      >
        {t('common.back')}
      </Link>
    </header>
  );
}

export function EmployerTermDetailPage() {
  const { termId } = useParams();
  const term = EMPLOYER_TERMS.find((item) => item.id === termId);
  return (
    <div className="mx-auto w-full max-w-[640px] pt-[45px] pb-16">
      <EmployerTermsHeader
        title={term?.label ?? '약관을 찾을 수 없어요'}
        backTo="/employer/settings/terms"
      />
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
