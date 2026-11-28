import { useState } from 'react';
import backIcon from '../../assets/icons/student/documents/back.svg';

const notices = [
  '회원 탈퇴를 신청하면 서비스 이용이 중지되고, 다른 이용자에게 회원님의 개인정보가 더 이상 공개되지 않습니다.',
  '실수로 인한 탈퇴에 대비하여 계정 복구를 위한 30일의 유예기간을 선택할 수 있습니다. 유예기간에 동의하면 계정은 비활성화 상태로 보관되며, 30일 이내에 본인 확인 후 복구를 요청할 수 있습니다.',
  '30일이 지나면 탈퇴가 최종 완료되고, 법령상 별도의 보존 의무가 있는 정보를 제외한 개인정보는 파기됩니다.',
  '유예기간을 원하지 않는 경우 즉시 탈퇴 및 개인정보 삭제를 요청할 수 있습니다.',
];

const reasons = [
  '더 이상 외국인 유학생 지원을 하지 않아요',
  '원하는 일자리를 찾지 못했어요',
  '사용이 불편해요',
  '기타',
];

function WithdrawalCheckbox({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <span className="relative mt-0.5 size-5 shrink-0">
      <input
        className="peer m-0 size-5 cursor-pointer appearance-none rounded-[6px] border border-[rgba(112,115,124,0.32)] bg-white checked:border-[#00B894] checked:bg-[#00B894] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00B894]"
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden size-5 text-white peer-checked:block" viewBox="0 0 20 20" fill="none">
        <path d="m4.5 10 3.5 3.5 7.5-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function StudentWithdrawalPage({ onBack }: { onBack: () => void }) {
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [recoveryAgreed, setRecoveryAgreed] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  return (
    <main className="relative mx-auto h-[844px] w-full max-w-[390px] overflow-hidden bg-[#F5F5F5] font-['Pretendard','Apple_SD_Gothic_Neo','Noto_Sans_KR',sans-serif] tracking-[-0.02em] text-[#1D1F20]">
      <div className="h-full overflow-y-auto px-6 pt-[61px] pb-[120px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button aria-label="뒤로가기" className="-ml-[10px] grid size-8 place-items-center border-0 bg-transparent p-0" type="button" onClick={onBack}>
          <img alt="" className="h-4 w-2" src={backIcon} />
        </button>
        <h1 className="m-0 mt-2 text-[26px] leading-[1.5] font-semibold">회원 탈퇴</h1>
        <p className="m-0 mt-2 text-[13px] leading-[1.5] text-[#55595B]">탈퇴 전에 아래 내용을 꼭 확인해주세요</p>

        <div className="mt-6 space-y-3 rounded-[12px] bg-white p-4 shadow-[1px_1px_20px_rgba(0,0,0,0.04)]">
          {notices.map((notice) => (
            <div className="flex items-start gap-2" key={notice}>
              <span aria-hidden="true" className="mt-[3px] grid size-[14px] shrink-0 place-items-center rounded-full bg-[#3182F6] text-[11px] leading-none font-bold text-white">i</span>
              <p className="m-0 text-[13px] leading-[1.5] text-[#55595B]">{notice}</p>
            </div>
          ))}
        </div>

        <section className="mt-6">
          <h2 className="m-0 text-[15px] leading-[1.5] font-semibold">탈퇴 사유 (선택)</h2>
          <div className="mt-3 flex flex-col gap-5 rounded-[15px] bg-white p-5 shadow-[1px_1px_10px_rgba(0,0,0,0.04)]">
            {reasons.map((reason) => (
              <label className="flex items-start gap-3 text-[15px] leading-[1.5] font-medium" key={reason}>
                <WithdrawalCheckbox checked={selectedReasons.includes(reason)} onChange={(checked) => setSelectedReasons((current) => checked ? [...current, reason] : current.filter((item) => item !== reason))} />
                {reason}
              </label>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="m-0 text-[15px] leading-[1.5] font-semibold">탈퇴 동의</h2>
          <div className="mt-3 flex flex-col gap-5 rounded-[15px] bg-white p-5 shadow-[1px_1px_10px_rgba(0,0,0,0.04)]">
            <label className="flex items-start gap-3 text-[15px] leading-[1.5] font-medium">
              <WithdrawalCheckbox checked={agreed} onChange={setAgreed} />
              [필수] 회원 탈퇴 유의사항을 확인하였으며 동의합니다.
            </label>
            <label className="flex items-start gap-3 text-[15px] leading-[1.5] font-medium">
              <WithdrawalCheckbox checked={recoveryAgreed} onChange={setRecoveryAgreed} />
              [선택] 계정 복구를 위한 30일간의 개인정보 보관에 동의합니다.
            </label>
          </div>
        </section>
      </div>

      <div className="absolute right-0 bottom-0 left-0 bg-[#F5F5F5] px-6 pt-3 pb-[34px]">
        <button className="h-[54px] w-full rounded-[15px] border-0 bg-[#E05260] text-[17px] font-medium text-white disabled:opacity-50" type="button" disabled={!agreed} onClick={() => setShowConfirm(true)}>탈퇴하기</button>
      </div>

      {showConfirm && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 px-6" role="dialog" aria-modal="true" aria-labelledby="withdrawal-confirm-title">
          <div className="w-full rounded-[20px] bg-[#F5F5F5] px-6 pt-7 pb-6">
            <h2 id="withdrawal-confirm-title" className="m-0 text-[22px] leading-[1.5] font-semibold">정말 탈퇴하시겠어요?</h2>
            <p className="m-0 mt-4 text-[13px] leading-[1.5] text-[#55595B]">탈퇴하면 계정과 개인정보가 삭제돼요. 30일 유예에 동의하신 경우 30일 이내에 복구를 요청할 수 있어요.</p>
            {unavailable && <p role="status" className="m-0 mt-3 text-[13px] text-[#E05260]">현재 회원 탈퇴를 처리할 수 없습니다.</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="h-[54px] rounded-[15px] border border-[#DADDE0] bg-white text-[17px] font-medium" type="button" onClick={() => { setShowConfirm(false); setUnavailable(false); }}>취소</button>
              <button className="h-[54px] rounded-[15px] border-0 bg-[#E05260] text-[17px] font-medium text-white" type="button" onClick={() => setUnavailable(true)}>탈퇴하기</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
