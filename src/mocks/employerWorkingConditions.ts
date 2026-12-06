import type { WorkingConditions } from '../types/studentWorkingConditions';

// Display-only fixture for the existing D-2-2 / TOPIK 3 demo student.
// A shared limit keeps all three periods consistent with the response contract.
export const DEMO_EMPLOYER_WORKING_CONDITIONS: WorkingConditions = {
  basicInformation: {
    visaCode: 'D-2-2',
    studyProgram: 'BACHELOR',
    gradeLevel: 2,
    universityName: '하이어링크대학교',
    campusName: '서울캠퍼스',
    topikLevel: 3,
    previousSemesterGpa: 3.5,
  },
  calculatedOn: '2026-12-06',
  accreditationEffectiveFrom: '2026-01-01',
  estimate: {
    requiredTopikLevel: 4,
    topikRequirementMet: false,
    accreditedUniversity: false,
    excellentGrades: false,
    excellentKorean: false,
    additionalWeekdayHours: 0,
    combinedWeeklyLimitHours: 10,
    termWeekdays: { type: 'SHARED_WEEKLY_LIMIT', hours: null },
    weekendsAndHolidays: { type: 'SHARED_WEEKLY_LIMIT', hours: null },
    vacations: { type: 'SHARED_WEEKLY_LIMIT', hours: null },
  },
  notice:
    '화면 확인을 위한 데모 데이터입니다. 실제 근로자격이나 허용 근무시간을 판정한 결과가 아니며, 실제 서비스에서는 서버의 분석 결과와 시간제취업 허가 조건을 확인해 주세요.',
};
