export type WorkingPeriodLimit = {
  type: 'WEEKDAY_LIMIT' | 'SHARED_WEEKLY_LIMIT' | 'NO_TIME_CAP';
  hours: number | null;
};

export type WorkingConditions = {
  basicInformation: {
    visaCode: string;
    studyProgram: string;
    gradeLevel: number;
    universityName: string;
    campusName: string | null;
    topikLevel: number | null;
    previousSemesterGpa: number | null;
  };
  calculatedOn: string;
  accreditationEffectiveFrom: string;
  estimate: {
    requiredTopikLevel: number;
    topikRequirementMet: boolean;
    accreditedUniversity: boolean;
    excellentGrades: boolean;
    excellentKorean: boolean;
    additionalWeekdayHours: number;
    combinedWeeklyLimitHours: number | null;
    termWeekdays: WorkingPeriodLimit;
    weekendsAndHolidays: WorkingPeriodLimit;
    vacations: WorkingPeriodLimit;
  };
  notice: string;
};
