import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import hirelinkBigLogo from "../../assets/hirelink-biglogo.svg";
import hirelinkTextLogo from "../../assets/hirelink-text.svg";
import hirelinkSymbol from "../../assets/figma-hirelink-symbol.svg";

interface EmployerAuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  termsStep?: boolean;
}

function EmployerAuthLayout({
  title,
  description,
  children,
  termsStep = false,
}: EmployerAuthLayoutProps) {
  if (termsStep) {
    return (
      <main className="min-h-screen bg-[#f5f5f5] px-6 pb-16 pt-[130px]">
        <Link to="/employer/entry" aria-label="사업주 로그인 화면으로 이동" className="absolute top-[27px] left-[54px] flex items-center gap-1.5">
          <img src={hirelinkSymbol} alt="" width={31} height={30} />
          <img src={hirelinkTextLogo} alt="HIRELINK" width={150} />
        </Link>
        <div className="mx-auto w-full max-w-[540px]">
          <header className="text-center">
            <h1 className="text-[28px] leading-[1.25] font-semibold tracking-[-0.02em] text-[#1d1f20]">{title}</h1>
            <p className="mt-5 text-base leading-5 text-[#707577]">{description}</p>
          </header>
          <div className="mt-4">
            <p className="text-xs font-medium text-[#55595b]">1/3 약관 동의</p>
            <div className="mt-2 flex gap-2" aria-hidden="true">
              <span className="h-[7px] flex-1 rounded-[3px] bg-[#00b894]" />
              <span className="h-[7px] flex-1 rounded-[3px] bg-[#e6e8e9]" />
              <span className="h-[7px] flex-1 rounded-[3px] bg-[#e6e8e9]" />
            </div>
          </div>
          <div className="mt-16">{children}</div>
        </div>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-white px-6 py-16 sm:py-20">
      <div className="mx-auto flex w-full max-w-[480px] flex-col items-center">
        <Link
          to="/employer/entry"
          aria-label="사업주 로그인 화면으로 이동"
          className="flex flex-col items-center"
        >
          <img
            src={hirelinkBigLogo}
            alt=""
            className="h-[118px] w-[124px] object-contain"
          />
          <img
            src={hirelinkTextLogo}
            alt="HIRELINK"
            className="mt-4 h-[42px] w-[236px] object-contain"
          />
        </Link>

        <header className="mt-12 w-full text-center">
          <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.28px] text-[#171719]">
            {title}
          </h1>
          <p className="mt-2 text-base leading-6 text-[#6d7683]">
            {description}
          </p>
        </header>

        <div className="mt-10 w-full">{children}</div>
      </div>
    </main>
  );
}

export default EmployerAuthLayout;
