import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import hirelinkSymbol from '../../assets/figma-hirelink-symbol.svg';
import hirelinkWordmark from '../../assets/hirelink-text.svg';
import applicantsActiveIcon from '../../assets/employer/applicants-active.svg';
import applicantsIcon from '../../assets/employer/applicants.svg';
import bellIcon from '../../assets/employer/bell.svg';
import dashboardActiveIcon from '../../assets/employer/dashboard-active.svg';
import dashboardIcon from '../../assets/employer/dashboard.svg';
import hiredStudentsActiveIcon from '../../assets/employer/hired-students-active.svg';
import hiredStudentsIcon from '../../assets/employer/hired-students.svg';
import jobsActiveIcon from '../../assets/employer/jobs-active.svg';
import jobsIcon from '../../assets/employer/jobs.svg';
import mypageActiveIcon from '../../assets/employer/mypage-active.svg';
import mypageIcon from '../../assets/employer/mypage.svg';
import settingsIcon from '../../assets/employer/settings.svg';
import { IS_DEMO_MODE } from '../../config/demoMode';
import { useEmployerProfile } from '../../hooks/useEmployerProfile';

const NAVIGATION_ITEMS = [
  {
    label: '대시보드',
    to: '/employer/dashboard',
    icon: dashboardIcon,
    activeIcon: dashboardActiveIcon,
  },
  {
    label: '채용 공고',
    to: '/employer/jobs',
    icon: jobsIcon,
    activeIcon: jobsActiveIcon,
  },
  {
    label: '지원자',
    to: '/employer/applicants',
    icon: applicantsIcon,
    activeIcon: applicantsActiveIcon,
  },
  {
    label: '채용 유학생',
    to: '/employer/hired',
    icon: hiredStudentsIcon,
    activeIcon: hiredStudentsActiveIcon,
  },
  {
    label: '마이페이지',
    to: '/employer/mypage',
    icon: mypageIcon,
    activeIcon: mypageActiveIcon,
  },
] as const;

function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-20 flex h-16 min-w-[1024px] items-center justify-between border-b border-[#e6e8e9] bg-white px-6">
      <NavLink
        to="/employer/dashboard"
        aria-label="HIRELINK 사업주 대시보드"
        className="flex items-center gap-[5.4px]"
      >
        <img
          src={hirelinkSymbol}
          alt=""
          width={28}
          height={26}
          className="block"
        />
        <img src={hirelinkWordmark} alt="" width={150} className="block" />
      </NavLink>

      <div className="flex items-center gap-2">
        <NavLink
          to="/employer/notifications"
          aria-label="알림"
          className={({ isActive }) =>
            `flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-[#f4f4f5] active:bg-[#e8eaed] ${isActive ? 'bg-[#f2f3f5]' : ''}`
          }
        >
          <img src={bellIcon} alt="" width={24} height={24} />
        </NavLink>
        <NavLink
          to="/employer/settings"
          aria-label="설정"
          className={({ isActive }) =>
            `flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-[#f4f4f5] active:bg-[#e8eaed] ${isActive ? 'bg-[#f2f3f5]' : ''}`
          }
        >
          <img src={settingsIcon} alt="" width={24} height={24} />
        </NavLink>
      </div>
    </header>
  );
}

function Sidebar() {
  const location = useLocation();
  const isApplicantsRoute =
    location.pathname.startsWith('/employer/applicants') ||
    (/^\/employer\/jobs\/[^/]+\/applicants$/.test(location.pathname) ?? false);

  const isNavigationItemActive = (itemPath: string) => {
    if (itemPath === '/employer/applicants') return isApplicantsRoute;

    if (itemPath === '/employer/jobs') {
      return (
        location.pathname.startsWith('/employer/jobs') && !isApplicantsRoute
      );
    }

    return (
      location.pathname === itemPath ||
      location.pathname.startsWith(`${itemPath}/`)
    );
  };

  return (
    <aside className="fixed top-16 bottom-0 left-0 z-10 w-[230px] border-r border-[#e1e2e4] bg-white px-3 pt-10">
      <nav aria-label="사업주 메뉴">
        <ul className="flex flex-col gap-1">
          {NAVIGATION_ITEMS.map((item) => {
            const isCurrent = isNavigationItemActive(item.to);

            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/employer/dashboard'}
                  className={() => {
                    return `flex h-11 items-center gap-3 rounded-lg px-5 text-sm transition-colors ${
                      isCurrent
                        ? 'bg-[#e8f7f3] font-semibold text-[#2e6c5a]'
                        : 'font-medium text-[#6d7683] hover:bg-[#f4f4f5] hover:text-[#4e5259] active:bg-[#eceef0]'
                    }`;
                  }}
                >
                  {() => (
                    <>
                      <img
                        src={isCurrent ? item.activeIcon : item.icon}
                        alt=""
                        width={24}
                        height={24}
                        className="block shrink-0"
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

function SmallScreenAccessNotice() {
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

function EmployerLayout() {
  const { loadProfile } = useEmployerProfile();

  useEffect(() => {
    void loadProfile().catch(() => {
      // 각 화면은 기존 상태를 유지하고, API 오류는 호출 지점의 정책에 맡깁니다.
    });
  }, [loadProfile]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f5f5f5]">
      <div className="min-h-screen min-w-[1024px]">
        <Header />
        <Sidebar />
        <main className="min-h-screen pl-[230px] pt-16">
          <div className="mx-auto w-full max-w-[1050px] px-6 xl:px-10">
            <Outlet />
          </div>
        </main>
        {IS_DEMO_MODE && (
          <div className="fixed right-3 bottom-3 z-50 rounded-md bg-[#171719]/80 px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-white shadow-sm">
            DEMO MODE
          </div>
        )}
      </div>
      <SmallScreenAccessNotice />
    </div>
  );
}

export default EmployerLayout;
