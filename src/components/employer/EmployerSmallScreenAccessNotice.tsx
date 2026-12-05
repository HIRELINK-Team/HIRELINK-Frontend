function EmployerSmallScreenAccessNotice() {
  return (
    <div
      className="fixed inset-0 z-[100] hidden touch-none items-center justify-center overflow-hidden bg-[#171719]/45 p-6 backdrop-blur-[2px] [@media(max-width:1023px)]:flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employer-small-screen-title"
      aria-describedby="employer-small-screen-description"
    >
      <section className="w-full max-w-[420px] rounded-2xl border border-[rgba(112,115,124,0.16)] bg-white px-8 py-10 text-center shadow-[0_12px_32px_rgba(23,23,25,0.18)]">
        <h2
          id="employer-small-screen-title"
          className="text-2xl leading-normal font-semibold text-[#171719]"
        >
          더 큰 화면에서 이용해 주세요
        </h2>
        <p
          id="employer-small-screen-description"
          className="mt-3 text-base leading-6 text-[#6d7683]"
        >
          HIRELINK 사업주 서비스는
          <br />
          PC 환경에 최적화되어 있습니다.
          <br />
          화면 너비를 늘리거나 더 큰 화면에서 접속해 주세요.
        </p>
      </section>
    </div>
  );
}

export default EmployerSmallScreenAccessNotice;
