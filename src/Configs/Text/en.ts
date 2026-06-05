export const enText = {
  common: {
    language: "Language",
    indonesia: "Indonesian",
    english: "English",
    openMenu: "Open menu",
    close: "Close",
    confirm: "Confirm",
    cancel: "Cancel",
    save: "Save",
    continue: "Continue",
    claim: "Claim",
    impact: "Impact",
    reward: "Reward",
    day: "Day",
    level: "Lv",
    soon: "Soon",
    year: "Year",
    gameYear: "Year",
  },
  employeeDetail: {
    notFound: "Employee data could not be found",
    backToEmployees: "Back to Employee Activity",
      statuses: {
    working: "Working",
    leave: "On Leave",
    inactive: "Inactive",
  },
    activity: {
  title: "Activity Timeline",
  description:
    "Review employee events, achievements, warnings, and daily activities.",

  summary: {
    total: "Total Activities",
  },

  filters: {
    all: "All",
  },

  types: {
    positive: "Positive",
    warning: "Warning",
    negative: "Negative",
    neutral: "Neutral",
  },

  actions: {
    viewDetail: "View Detail",
  },

  empty: "There are no activities matching this filter.",
},
    history: {
  title: "Employee History",
  description:
    "Review important changes, achievements, promotions, and employment history.",

  summary: {
    totalRecords: "Total Records",
    joinedDate: "Joined Date",
    currentRole: "Current Role",
    department: "Department",
  },

  latest: {
    title: "Latest Change",
    badge: "Latest",
  },

  empty: "There is no employment history for this employee yet.",
},
    requests: {
  title: "Employee Requests",
  
  description:
    "Review overtime, leave, attendance correction, and salary review requests.",

  summary: {
    total: "Total Requests",
  },

  filters: {
    all: "All",
  },

  labels: {
    request: "Request",
    type: "Type",
    submittedAt: "Submitted Date",
    status: "Status",
    action: "Action",
  },

  types: {
    leave: "Leave Request",
    overtime: "Overtime Request",
    "attendance-correction": "Attendance Correction",
    "salary-review": "Salary Review",
  },

  statuses: {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  },

  actions: {
    approve: "Approve",
    reject: "Reject",
    review: "Review",
    viewDetail: "View Detail",
  },

  empty: "There are no requests matching this filter.",
},
    payroll: {
  title: "Payroll History",
  description:
    "Review employee salary, overtime, bonuses, deductions, and payouts.",

  summary: {
    totalRecords: "Total Records",
    totalPaid: "Total Paid",
    paidRecords: "Paid Records",
    needsAttention: "Needs Attention",
  },

  latest: {
    title: "Latest Payroll",
  },

  labels: {
    payrollRecord: "Payroll Record",
    period: "Period",
    baseSalary: "Base Salary",
    overtime: "Overtime",
    bonus: "Bonus",
    deduction: "Deduction",
    finalPayout: "Final Payout",
    status: "Status",
    action: "Action",
  },

  statuses: {
    paid: "Paid",
    pending: "Pending",
    review: "Needs Review",
  },

  actions: {
    review: "Review Payroll",
    completed: "Completed",
  },

  empty: "There is no payroll history for this employee yet.",
},
    attendance: {
  title: "Attendance History",
  description:
    "Review employee attendance, late arrivals, leave, and absence records.",

  summary: {
    total: "Total Records",
  },

  labels: {
    record: "Attendance Record",
    date: "Date",
    clockIn: "Clock In",
    clockOut: "Clock Out",
    status: "Status",
    lateMinutes: "Late Duration",
    minutes: "minutes",
    notAvailable: "Not available",
  },

  statuses: {
    present: "Present",
    late: "Late",
    absent: "Absent",
    leave: "Leave",
  },

  empty: "There is no attendance history for this employee yet.",
},
    sections: {
      stats: "Employee Stats",
      latestActivity: "Latest Activity",
      currentCondition: "Current Condition",
      pendingRequests: "Pending Requests",
    },

    descriptions: {
      latestActivity:
        "Recent activities and events involving this employee.",
      currentCondition:
        "A summary of the employee's current condition and risks.",
      pendingRequests:
        "Employee requests that are still waiting for review.",
    },

    empty: {
      activities: "There are no recent activities.",
      requests: "There are no pending requests.",
    },

    requestStatuses: {
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
    },

    actions: {
      reviewRequest: "Review Request",
    },
    tabs: {
      overview: "Overview",
      activity: "Activity",
      attendance: "Attendance",
      payroll: "Payroll",
      requests: "Requests",
      history: "History",
    },

    stats: {
      mood: "Mood",
      skill: "Skill",
      performance: "Performance",
      discipline: "Discipline",
      trust: "Trust",
      resignationRisk: "Resignation Risk",
    },

    labels: {
      department: "Department",
      employmentType: "Employment Type",
      joinedAt: "Joined Date",
      salary: "Salary",
      currentStatus: "Current Status",
      personality: "Personality",
      latestActivity: "Latest Activity",
      pendingRequests: "Pending Requests",
    },
  },
  calendar: {
    yearPrefix: "Year ",
    morning: "Morning Shift",
    afternoon: "Afternoon Shift",
    evening: "Evening Shift",
    endOfDay: "End of Day",
  },

  gameShell: {
    title: "TinyHRIS",
    subtitle: "HR Operations Simulator",
    dashboard: "Dashboard",
    attendance: "Attendance",
    timeManagement: "Time Management",
    payroll: "Payroll",
    employeeActivity: "Employee Activity",
    recruitment: "Recruitment",
    companyProgress: "Company Progress",
    systemOnline: "System Online",
  },

  stats: {
    officeCash: "Office Cash",
    reputation: "Company Reputation",
    employeeTrust: "Employee Trust",
    recruitmentCredits: "Recruitment Credits",
    teamMood: "Team Mood",
    productivity: "Productivity",
    discipline: "Discipline",
    officeTension: "Office Tension",
  },

  dashboard: {
    header: "HR Command Center",
    subheader: "Manage attendance, employee activity, company reputation, and office cash flow.",
    dailyObjective: "Daily Objectives",
    activeEvents: "Active Events",
    employeeRisk: "Employee Risk",
    attendanceSnapshot: "Attendance Snapshot",
    resolveEvent: "Resolve Event",
    noEvent: "No active events",
    noEventDescription: "The office is stable for now. Keep monitoring attendance and the next payout.",
    present: "Present",
    late: "Late",
    absent: "Absent",
    earlyOut: "Early Out",
  },

  attendance: {
    header: "Attendance Station",
    subheader: "Start your workday, check attendance status, and claim your daily reward.",
    currentStatus: "Current Status",
    notStarted: "Not Clocked In",
    working: "Working",
    clockedOut: "Clocked Out",
    clockIn: "Clock In",
    clockOut: "Clock Out",
    alreadyClockedIn: "You already clocked in today.",
    clockInReward: "Daily login reward is active after clocking in.",
    workSession: "Work Session",
    officeTime: "Office Time",
    cameraBonus: "Camera Bonus",
    cameraBonusDescription: "Enable camera validation for trust and discipline bonuses.",
    dailyReward: "Daily Reward",
    claimReward: "Claim Reward",
    rewardClaimed: "Today's reward has been claimed.",
  },

  timeManagement: {
    header: "Time Management",
    subheader: "Monitor daily attendance, lateness risk, correction requests, and team audit logs.",
    overview: "Today Overview",
    attendanceBoard: "Attendance Board",
    correctionRequests: "Correction Requests",
    auditLog: "Audit Log",
    employee: "Employee",
    department: "Department",
    status: "Status",
    clockIn: "Clock In",
    clockOut: "Clock Out",
    workHours: "Work Hours",
    risk: "Risk",
    note: "Note",
    review: "Review",
    approve: "Approve",
    reject: "Reject",
  },

  employeeActivity: {
    header: "Employee Activity",
    subheader: "Monitor mood, performance, requests, daily activity, and resignation risk.",
    teamCondition: "Team Condition",
    employeeCards: "Employee Cards",
    activityFeed: "Activity Timeline",
    priorityRequests: "Priority Requests",
    watchlist: "Watchlist",
    mood: "Mood",
    performance: "Performance",
    discipline: "Discipline",
    resentment: "Resentment",
    resignationRisk: "Resignation Risk",
    status: "Status",
    talk: "Talk",
    reviewRequest: "Review Request",
    monitor: "Monitor",
    stable: "Stable",
    highWorkload: "High Workload",
    mediumRisk: "Medium Risk",
  },

  payroll: {
    header: "Payroll Control",
    subheader: "Manage monthly payouts, compensation policy, overtime, deductions, bonuses, and payroll complaints.",
    nextPayout: "Next Payout",
    payrollCycle: "Payroll Cycle",
    monthlyPayroll: "Monthly Payroll",
    monthlyPayrollHelper: "Total payout this month",
    pendingPayout: "Pending Payout",
    pendingPayoutHelper: "Waiting for HR review",
    payrollTrust: "Payroll Trust",
    payrollTrustHelper: "Trust toward payout accuracy",
    riskAlert: "Risk Alert",
    riskAlertHelper: "Issues that need review",
    policyPreset: "Payroll Policy",
    compensationPolicy: "Compensation Policy",
    cashStability: "Cash Stability",
    payrollRisk: "Payroll Risk",
    payoutReview: "Payout Review",
    processPayout: "Process Payout",
    employee: "Employee",
    department: "Department",
    baseSalary: "Base Salary",
    overtime: "Overtime",
    bonus: "Bonus",
    deduction: "Deduction",
    finalPayout: "Final Payout",
    status: "Status",
    note: "Note",
    payrollIssues: "Payroll Issues",
    review: "Review",
    hold: "Hold",
    payoutPreview: "Payout Preview",
    totalPayout: "Total Payout",
    cashAfterPayout: "Cash After Payout",
    cashAfterPayoutNote: "This is still dummy data to preview cash-flow pressure before the backend is built.",
    dummyOnly: "Dummy Simulation",
    dummyOnlyDescription: "Payroll buttons and numbers are currently for UI/UX validation only. Final logic will move to the backend.",
  },


  recruitment: {
    header: "Recruitment Center",
    subheader: "Create custom AI employees, open job positions, and review applicants attracted by company quality.",
    recruitmentCredits: "Recruitment Credits",
    hiringAttractiveness: "Hiring Attractiveness",
    openPositions: "Open Positions",
    openPositionsHelper: "Active hiring campaigns",
    applicantQuality: "Applicant Quality",
    applicantQualityHelper: "Average applicant strength",
    companyPopularity: "Company Popularity",
    companyPopularityHelper: "How attractive your company is",
    pendingInterviews: "Pending Interviews",
    pendingInterviewsHelper: "Need HR decision",
    salaryCompetitiveness: "Salary Competitiveness",
    salaryCompetitivenessHelper: "Offer strength in the market",
    addCustomEmployee: "Add Custom Employee",
    addCustomEmployeeDescription: "Fill basic employee data. The UI will generate dummy AI stats and mood so the employee can be previewed before the backend exists.",
    aiEmployeePreview: "AI Employee Preview",
    fullName: "Full Name",
    nickname: "Nickname",
    department: "Department",
    role: "Role / Position",
    startingSalary: "Starting Salary",
    personalityHint: "Personality Hint",
    personalityCalm: "Calm",
    personalityAmbitious: "Ambitious",
    personalityStrict: "Strict",
    personalitySocial: "Social",
    generatedStats: "Generated Stats",
    dummyGenerated: "Dummy generated from form",
    createEmployee: "Create Employee",
    openJobPosition: "Open Job Position",
    openJobPositionDescription: "Activate a hiring campaign. Applicants appear from the system and their quality is influenced by reputation, payroll trust, salary, and popularity.",
    activateOpening: "Activate Opening",
    openActive: "Open Active",
    paused: "Paused",
    urgency: "Urgency",
    applicants: "Applicants",
    daysOpen: "Days Open",
    hiringStyle: "Hiring Style",
    status: "Status",
    companyAttractiveness: "Company Attractiveness",
    forecast: "Forecast",
    applicantPool: "Applicant Pool",
    applicantPoolDescription: "Applicants currently entering because job openings are active.",
    applicantPoolPaused: "Job opening is paused. Only saved talent pool candidates are visible.",
    skill: "Skill",
    mood: "Mood",
    motivation: "Motivation",
    discipline: "Discipline",
    performance: "Performance",
    cultureFit: "Culture Fit",
    risk: "Risk",
    resignationRisk: "Resignation Risk",
    salaryExpectation: "Salary Expectation",
    interview: "Interview",
    hire: "Hire",
    reject: "Reject",
    dummyOnly: "Dummy Simulation",
    dummyOnlyDescription: "Recruitment forms, applicant actions, and generated stats are currently UI-only. Final applicant generation and employee creation will move to the backend.",
  },
} as const;
