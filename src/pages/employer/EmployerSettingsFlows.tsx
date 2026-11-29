import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useEmployerProfile } from '../../hooks/useEmployerProfile';
import { useEmployerDashboard } from '../../hooks/useEmployerDashboard';

const card = 'rounded-xl border border-[rgba(112,115,124,0.16)] bg-white p-8 shadow-[0_2px_8px_-2px_rgba(23,23,25,0.1),0_1px_2px_rgba(23,23,25,0.06)]';
const input = 'h-12 w-full rounded-xl border border-[rgba(112,115,124,0.16)] bg-white px-4 text-base outline-none focus:border-[#00b894]';
const outlineButton = 'h-12 w-40 rounded-xl border border-[rgba(112,115,124,0.32)] bg-white text-sm font-medium';
const primaryButton = 'h-12 w-40 rounded-xl bg-[#00b894] text-sm font-semibold text-white disabled:opacity-45';

function Heading({ title, description }: { title: string; description?: string }) {
  return <header><h1 className="text-[28px] font-semibold leading-[1.25] text-[#1d1f20]">{title}</h1>{description && <p className="mt-2 text-base text-[#707577]">{description}</p>}</header>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-base font-medium text-[#1d1f20]"><span className="mb-2 block">{label}</span>{children}</label>;
}

export function EmployerInquiryPage() {
  const navigate = useNavigate();
  const { profile } = useEmployerProfile();
  const [type, setType] = useState('사용 방법');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setUnavailable(true); };
  return <div className="w-full pt-[45px] pb-16">
    <Heading title="개발자에게 문의하기" description="사용 중 궁금한 점이나 바라는 점을 알려주세요" />
    <form className="mt-10" onSubmit={handleSubmit}>
      <div className={`${card} space-y-6`}>
        <div className="grid grid-cols-2 gap-6">
          <Field label="문의 유형"><select value={type} onChange={(event) => setType(event.target.value)} className={input}><option>사용 방법</option><option>오류 신고</option><option>기타 문의</option></select></Field>
          <Field label="답변 받을 이메일"><input type="email" value={profile.email} readOnly className={`${input} bg-[#f3f4f4] text-[#707577]`} /></Field>
        </div>
        <Field label="제목"><input className={input} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required placeholder="문의 제목을 입력해주세요" /></Field>
        <Field label="내용"><textarea className={`${input} h-32 resize-y py-4`} value={content} onChange={(event) => setContent(event.target.value)} maxLength={2000} required placeholder="어떤 점이 궁금하거나 불편한지 자세하게 적어주세요" /></Field>
      </div>
      <div className="mt-5 flex justify-end gap-2"><button type="button" className={outlineButton} onClick={() => navigate('/employer/settings')}>취소</button><button type="submit" className={primaryButton}>문의 보내기</button></div>
    </form>
    {unavailable && <ConfirmModal title="문의 전송 준비 중" confirmLabel="확인" onCancel={() => setUnavailable(false)} onConfirm={() => setUnavailable(false)}><p className="mt-3 text-sm text-[#707577]">문의가 전송되지 않았어요. 문의 기능은 아직 연결되지 않았습니다.</p></ConfirmModal>}
  </div>;
}

const reasons = ['더 이상 외국인 유학생을 채용하지 않아요', '원하는 유학생을 찾지 못했어요', '사용이 불편해요', '기타'];

export function EmployerWithdrawalPage() {
  const navigate = useNavigate();
  const { data, isLoading, loadError } = useEmployerDashboard();
  const [selected, setSelected] = useState<string[]>([]);
  const [other, setOther] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  return <div className="w-full pt-[45px] pb-16">
    <Heading title="회원 탈퇴" description="탈퇴 전에 아래 내용을 꼭 확인해주세요" />
    <div className={`${card} mt-8`}><h2 className="font-medium">진행 중인 항목</h2><div className="mt-4 grid grid-cols-3 gap-4">{[['모집 중 공고', !isLoading && !loadError ? `${data.recruitingCount}건` : '—'], ['응답 대기 지원자', !isLoading && !loadError && data.failedApplicationJobIds.length === 0 ? `${data.waitingResponseCount}명` : '—'], ['채용 유학생', '—']].map(([label, value]) => <div key={label} className="rounded-xl bg-[#f3f4f4] p-4"><p className="text-sm text-[#707577]">{label}</p><p className="mt-2 text-lg font-medium">{value}</p></div>)}</div><p className="mt-3 text-sm text-[#707577]">공고와 지원자는 모집 중인 공고 기준이며, 전체 현황을 확인해 주세요.</p></div>
    <section className="mt-7"><h2 className="mb-3 text-lg font-medium">탈퇴하면 이렇게 돼요</h2><div className={`${card} space-y-2 text-sm text-[#55595b]`}><p>• 계정, 담당자, 사업장 정보 및 공고·지원·채용 기록이 삭제될 수 있어요.</p><p>• 계정 복구를 위한 개인정보 보관 여부는 탈퇴 기능 연결 후 확인할 수 있어요.</p></div></section>
    <section className="mt-7"><h2 className="mb-3 text-lg font-medium">탈퇴 사유</h2><div className={`${card} space-y-4`}>{reasons.map((reason) => <div key={reason}><label className="flex items-center gap-3 text-base"><input type="checkbox" className="size-5 accent-[#00b894]" checked={selected.includes(reason)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, reason] : current.filter((item) => item !== reason))} />{reason}</label>{reason === '기타' && selected.includes(reason) && <div className="ml-8 mt-3"><textarea className={`${input} h-24 py-3`} maxLength={100} value={other} onChange={(event) => setOther(event.target.value)} placeholder="사유를 직접 입력해주세요" /><p className="text-right text-xs text-[#707577]">{other.length} / 100</p></div>}</div>)}</div></section>
    <section className="mt-7"><h2 className="mb-3 text-lg font-medium">탈퇴 동의</h2><div className={`${card} space-y-4`}><label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#00b894]" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />[필수] 회원 탈퇴 유의사항을 확인하였으며 동의합니다.</label><label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-[#00b894]" checked={recovery} onChange={(event) => setRecovery(event.target.checked)} />[선택] 계정 복구를 위한 30일간의 개인정보 보관에 동의합니다.</label></div></section>
    <div className="mt-6"><Field label="비밀번호 확인"><input type="password" disabled placeholder="탈퇴 기능 연결 후 확인할 수 있어요" className={`${input} bg-[#f3f4f4]`} /></Field><p className="mt-2 text-sm text-[#707577]">탈퇴 기능이 연결되면 비밀번호 확인 및 보관 동의가 적용됩니다.</p></div>
    <div className="mt-6 flex justify-end gap-2"><button type="button" className={outlineButton} onClick={() => navigate('/employer/settings')}>취소</button><button type="button" className={primaryButton} disabled={!agreed} onClick={() => setShowConfirm(true)}>회원 탈퇴</button></div>
    {showConfirm && <ConfirmModal title="정말 탈퇴하시겠어요?" cancelLabel="취소" confirmLabel="탈퇴하기" onCancel={() => { setShowConfirm(false); setUnavailable(false); }} onConfirm={() => setUnavailable(true)}><p className="mt-3 text-sm text-[#707577]">탈퇴하면 계정과 개인정보가 삭제될 수 있어요.</p>{unavailable && <p role="alert" className="mt-3 text-sm text-red-600">탈퇴 기능이 아직 연결되지 않아 계정이 삭제되지 않았어요.</p>}</ConfirmModal>}
  </div>;
}

export function EmployerSettingsUnavailablePage({ title }: { title: string }) {
  const navigate = useNavigate();
  return <div className="w-full pt-[45px]"><Heading title={title} /><div className={`${card} mt-8 text-[#707577]`}>현재 제공할 정보가 없어요.</div><button className={`${outlineButton} mt-6`} type="button" onClick={() => navigate('/employer/settings')}>설정으로 돌아가기</button></div>;
}
