import { useState, type FormEvent } from 'react';

import backIcon from '../../assets/icons/student/customer-center-back.svg';
import chevronIcon from '../../assets/icons/student/customer-center-chevron.svg';

type StudentDeveloperInquiryPageProps = {
  initialEmail?: string;
  onBack: () => void;
};

export default function StudentDeveloperInquiryPage({
  initialEmail = '',
  onBack,
}: StudentDeveloperInquiryPageProps) {
  const [inquiryType, setInquiryType] = useState('usage');
  const [editedEmail, setEditedEmail] = useState<string | null>(null);
  const email = editedEmail ?? initialEmail;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // No student inquiry endpoint exists yet; do not claim a successful send.
    window.alert('문의 전송 기능은 현재 준비 중입니다.');
  };

  return (
    <main className="mx-auto flex h-dvh w-full max-w-[390px] flex-col bg-[#F5F5F5] px-6 pt-[61px] pb-[max(37px,env(safe-area-inset-bottom))] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#1D1F20]">
      <button
        aria-label="이전 화면으로"
        className="-ml-[10px] grid size-8 shrink-0 place-items-center border-0 bg-transparent p-0"
        type="button"
        onClick={onBack}
      >
        <img alt="" className="h-4 w-2" src={backIcon} />
      </button>

      <h1 className="m-0 mt-[19px] text-[26px] leading-[1.5] font-semibold">
        개발자에게 문의하기
      </h1>

      <form
        className="mt-[39px] flex min-h-0 flex-1 flex-col"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-[10px]">
          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-type"
          >
            문의유형
          </label>
          <div className="relative">
            <select
              className="h-[56px] w-full appearance-none rounded-[15px] border-[0.7px] border-[#B3B8B9] bg-transparent px-6 pr-12 text-[17px] leading-[1.5] text-[#1D1F20] outline-none"
              id="inquiry-type"
              value={inquiryType}
              onChange={(event) => setInquiryType(event.target.value)}
            >
              <option value="usage">사용 방법</option>
              <option value="problem">오류 신고</option>
              <option value="other">기타 문의</option>
            </select>
            <img
              alt=""
              className="pointer-events-none absolute top-1/2 right-6 h-[14px] w-[7px] -translate-y-1/2 rotate-90"
              src={chevronIcon}
            />
          </div>

          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-email"
          >
            답변 받을 이메일
          </label>
          <input
            className="h-[56px] w-full rounded-[15px] border-0 bg-[#D3D6D7] px-6 text-[17px] leading-[1.5] text-[#55595B] outline-none placeholder:text-[#909597]"
            id="inquiry-email"
            placeholder="이메일을 입력해주세요."
            required
            type="email"
            value={email}
            onChange={(event) => setEditedEmail(event.target.value)}
          />

          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-title"
          >
            제목
          </label>
          <input
            className="h-[56px] w-full rounded-[15px] border-[0.7px] border-[#B3B8B9] bg-transparent px-6 text-[17px] leading-[1.5] text-[#1D1F20] outline-none placeholder:text-[#B3B8B9]"
            id="inquiry-title"
            maxLength={100}
            placeholder="문의 제목을 입력해주세요."
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />

          <label
            className="block text-[15px] leading-[1.5]"
            htmlFor="inquiry-content"
          >
            내용
          </label>
          <textarea
            className="h-[176px] w-full resize-none rounded-[15px] border-[0.7px] border-[#B3B8B9] bg-transparent px-6 py-[14px] text-[17px] leading-[1.5] text-[#1D1F20] outline-none placeholder:text-[#B3B8B9]"
            id="inquiry-content"
            maxLength={2000}
            placeholder="어떤 점이 궁금하거나 불편한지 적어주세요"
            required
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </div>

        <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
          <button
            className="h-[57px] rounded-[15px] border-0 bg-[#B8EBDD] text-[20px] leading-[1.5] font-medium text-[#006E59]"
            type="button"
            onClick={onBack}
          >
            취소
          </button>
          <button
            className="h-[57px] rounded-[15px] border-0 bg-[#00B894] text-[20px] leading-[1.5] font-medium text-[#F5F5F5]"
            type="submit"
          >
            문의 보내기
          </button>
        </div>
      </form>
    </main>
  );
}
