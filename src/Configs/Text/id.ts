export const idText = {
  common: {
    language: "Bahasa",
    indonesia: "Indonesia",
    english: "Inggris",
    openMenu: "Buka menu",
    close: "Tutup",
    confirm: "Konfirmasi",
    cancel: "Batal",
    save: "Simpan",
    continue: "Lanjutkan",
    claim: "Klaim",
    impact: "Dampak",
    reward: "Reward",
    day: "Hari",
    level: "Lv",
    soon: "Soon",
    year: "Tahun",
    gameYear: "Tahun ke",
  },

  calendar: {
    yearPrefix: "Tahun ke-",
    morning: "Shift Pagi",
    afternoon: "Shift Siang",
    evening: "Shift Sore",
    endOfDay: "Akhir Hari",
  },

  gameShell: {
    title: "TinyHRIS",
    subtitle: "HR Operations Simulator",
    dashboard: "Dashboard",
    attendance: "Absensi",
    timeManagement: "Manajemen Waktu",
    payroll: "Payroll",
    employeeActivity: "Aktivitas Karyawan",
    recruitment: "Rekrutmen",
    companyProgress: "Progress Perusahaan",
    systemOnline: "Sistem Online",
  },

  stats: {
    officeCash: "Office Cash",
    reputation: "Reputasi Perusahaan",
    employeeTrust: "Kepercayaan Karyawan",
    recruitmentCredits: "Kredit Rekrutmen",
    teamMood: "Mood Tim",
    productivity: "Produktivitas",
    discipline: "Disiplin",
    officeTension: "Tensi Kantor",
  },

  dashboard: {
    header: "HR Command Center",
    subheader: "Kelola absensi, aktivitas karyawan, reputasi perusahaan, dan cash flow kantor.",
    dailyObjective: "Misi Harian",
    activeEvents: "Event Aktif",
    employeeRisk: "Risiko Karyawan",
    attendanceSnapshot: "Snapshot Absensi",
    resolveEvent: "Selesaikan Event",
    noEvent: "Tidak ada event aktif",
    noEventDescription: "Kondisi kantor sedang stabil. Pantau absensi dan payout berikutnya.",
    present: "Hadir",
    late: "Terlambat",
    absent: "Absen",
    earlyOut: "Pulang Cepat",
  },

  attendance: {
    header: "Attendance Station",
    subheader: "Mulai hari kerja, cek status absensi, dan dapatkan reward harian.",
    currentStatus: "Status Saat Ini",
    notStarted: "Belum Clock In",
    working: "Sedang Bekerja",
    clockedOut: "Sudah Clock Out",
    clockIn: "Clock In",
    clockOut: "Clock Out",
    alreadyClockedIn: "Kamu sudah clock in hari ini.",
    clockInReward: "Daily login reward aktif setelah clock in.",
    workSession: "Sesi Kerja",
    officeTime: "Jam Kantor",
    cameraBonus: "Camera Bonus",
    cameraBonusDescription: "Aktifkan validasi kamera untuk bonus trust dan discipline.",
    dailyReward: "Reward Harian",
    claimReward: "Klaim Reward",
    rewardClaimed: "Reward hari ini sudah diklaim.",
  },
  employeeDetail: {
    notFound: "Data karyawan tidak ditemukan",
    backToEmployees: "Kembali ke Aktivitas Karyawan",
      statuses: {
    working: "Sedang Bekerja",
    leave: "Sedang Izin",
    inactive: "Tidak Aktif",
  },
    activity: {
  title: "Timeline Aktivitas",
  description:
    "Lihat kejadian, pencapaian, peringatan, dan aktivitas harian karyawan.",

  summary: {
    total: "Total Aktivitas",
  },

  filters: {
    all: "Semua",
  },

  types: {
    positive: "Positif",
    warning: "Peringatan",
    negative: "Negatif",
    neutral: "Netral",
  },

  actions: {
    viewDetail: "Lihat Detail",
  },

  empty: "Tidak ada aktivitas yang cocok dengan filter ini.",
},
    history: {
      title: "Riwayat Karyawan",
      description:
        "Lihat perubahan penting, pencapaian, promosi, dan riwayat kerja karyawan.",

      summary: {
        totalRecords: "Total Riwayat",
        joinedDate: "Tanggal Bergabung",
        currentRole: "Posisi Saat Ini",
        department: "Departemen",
      },

      latest: {
        title: "Perubahan Terbaru",
        badge: "Terbaru",
      },

      empty: "Belum ada riwayat kerja untuk karyawan ini.",
    },
    requests: {
      title: "Permintaan Karyawan",
      description:
        "Review permintaan lembur, izin, koreksi kehadiran, dan peninjauan gaji.",

      summary: {
        total: "Total Permintaan",
      },

      filters: {
        all: "Semua",
      },

      labels: {
        request: "Permintaan",
        type: "Tipe",
        submittedAt: "Tanggal Diajukan",
        status: "Status",
        action: "Aksi",
      },

      types: {
        leave: "Permintaan Izin",
        overtime: "Permintaan Lembur",
        "attendance-correction": "Koreksi Kehadiran",
        "salary-review": "Peninjauan Gaji",
      },

      statuses: {
        pending: "Menunggu",
        approved: "Disetujui",
        rejected: "Ditolak",
      },

      actions: {
        approve: "Setujui",
        reject: "Tolak",
        review: "Review",
        viewDetail: "Lihat Detail",
      },

      empty: "Tidak ada permintaan pada filter ini.",
    },
    payroll: {
  title: "Riwayat Payroll",
  description:
    "Lihat rincian gaji, lembur, bonus, potongan, dan pembayaran karyawan.",

  summary: {
    totalRecords: "Total Catatan",
    totalPaid: "Total Dibayarkan",
    paidRecords: "Sudah Dibayar",
    needsAttention: "Perlu Perhatian",
  },

  latest: {
    title: "Payroll Terbaru",
  },

  labels: {
    payrollRecord: "Catatan Payroll",
    period: "Periode",
    baseSalary: "Gaji Pokok",
    overtime: "Lembur",
    bonus: "Bonus",
    deduction: "Potongan",
    finalPayout: "Total Pembayaran",
    status: "Status",
    action: "Aksi",
  },

  statuses: {
    paid: "Sudah Dibayar",
    pending: "Menunggu",
    review: "Perlu Review",
  },

  actions: {
    review: "Review Payroll",
    completed: "Selesai",
  },

  empty: "Belum ada riwayat payroll untuk karyawan ini.",
},
    attendance: {
  title: "Riwayat Kehadiran",
  description:
    "Lihat catatan kehadiran, keterlambatan, izin, dan absensi karyawan.",

  summary: {
    total: "Total Catatan",
  },

  labels: {
    record: "Catatan Kehadiran",
    date: "Tanggal",
    clockIn: "Clock In",
    clockOut: "Clock Out",
    status: "Status",
    lateMinutes: "Durasi Terlambat",
    minutes: "menit",
    notAvailable: "Belum tersedia",
  },

  statuses: {
    present: "Hadir",
    late: "Terlambat",
    absent: "Absen",
    leave: "Izin",
  },

  empty: "Belum ada riwayat kehadiran untuk karyawan ini.",
},
    sections: {
      stats: "Stat Karyawan",
      latestActivity: "Aktivitas Terbaru",
      currentCondition: "Kondisi Saat Ini",
      pendingRequests: "Permintaan Tertunda",
    },

    descriptions: {
      latestActivity:
        "Aktivitas dan kejadian terbaru dari karyawan ini.",
      currentCondition:
        "Ringkasan kondisi dan risiko karyawan saat ini.",
      pendingRequests:
        "Permintaan karyawan yang masih menunggu review.",
    },

    empty: {
      activities: "Belum ada aktivitas terbaru.",
      requests: "Tidak ada permintaan tertunda.",
    },

    requestStatuses: {
      pending: "Menunggu",
      approved: "Disetujui",
      rejected: "Ditolak",
    },

    actions: {
      reviewRequest: "Review Permintaan",
    },
    tabs: {
      overview: "Ringkasan",
      activity: "Aktivitas",
      attendance: "Kehadiran",
      payroll: "Payroll",
      requests: "Permintaan",
      history: "Riwayat",
    },

    stats: {
      mood: "Mood",
      skill: "Skill",
      performance: "Performa",
      discipline: "Disiplin",
      trust: "Kepercayaan",
      resignationRisk: "Risiko Resign",
    },

    labels: {
      department: "Departemen",
      employmentType: "Tipe Pekerjaan",
      joinedAt: "Tanggal Bergabung",
      salary: "Gaji",
      currentStatus: "Status Saat Ini",
      personality: "Kepribadian",
      latestActivity: "Aktivitas Terbaru",
      pendingRequests: "Permintaan Tertunda",
    },
  },
  timeManagement: {
    header: "Manajemen Waktu",
    subheader: "Pantau attendance harian, risiko telat, koreksi absensi, dan audit log tim.",
    overview: "Ringkasan Hari Ini",
    attendanceBoard: "Attendance Board",
    correctionRequests: "Request Koreksi",
    auditLog: "Audit Log",
    employee: "Karyawan",
    department: "Departemen",
    status: "Status",
    clockIn: "Masuk",
    clockOut: "Pulang",
    workHours: "Jam Kerja",
    risk: "Risiko",
    note: "Catatan",
    review: "Review",
    approve: "Approve",
    reject: "Reject",
  },

  employeeActivity: {
    header: "Aktivitas Karyawan",
    subheader: "Pantau mood, performa, request, aktivitas harian, dan risiko resign karyawan.",
    teamCondition: "Kondisi Tim",
    employeeCards: "Kartu Karyawan",
    activityFeed: "Timeline Aktivitas",
    priorityRequests: "Request Prioritas",
    watchlist: "Watchlist",
    mood: "Mood",
    performance: "Performa",
    discipline: "Disiplin",
    resentment: "Resentment",
    resignationRisk: "Risiko Resign",
    status: "Status",
    talk: "Talk",
    reviewRequest: "Review Request",
    monitor: "Monitor",
    stable: "Stabil",
    highWorkload: "Workload Tinggi",
    mediumRisk: "Risiko Sedang",
  },

  payroll: {
    header: "Payroll Control",
    subheader: "Kelola payout bulanan, policy kompensasi, overtime, potongan, bonus, dan komplain payroll.",
    nextPayout: "Payout Berikutnya",
    payrollCycle: "Siklus Payroll",
    monthlyPayroll: "Payroll Bulanan",
    monthlyPayrollHelper: "Total payout bulan ini",
    pendingPayout: "Pending Payout",
    pendingPayoutHelper: "Menunggu review HR",
    payrollTrust: "Payroll Trust",
    payrollTrustHelper: "Kepercayaan terhadap payout",
    riskAlert: "Risk Alert",
    riskAlertHelper: "Issue yang perlu dicek",
    policyPreset: "Policy Payroll",
    compensationPolicy: "Compensation Policy",
    cashStability: "Stabilitas Cash",
    payrollRisk: "Risiko Payroll",
    payoutReview: "Payout Review",
    processPayout: "Process Payout",
    employee: "Karyawan",
    department: "Departemen",
    baseSalary: "Gaji Pokok",
    overtime: "Overtime",
    bonus: "Bonus",
    deduction: "Potongan",
    finalPayout: "Final Payout",
    status: "Status",
    note: "Catatan",
    payrollIssues: "Issue Payroll",
    review: "Review",
    hold: "Hold",
    payoutPreview: "Preview Payout",
    totalPayout: "Total Payout",
    cashAfterPayout: "Cash Setelah Payout",
    cashAfterPayoutNote: "Angka ini masih dummy untuk melihat tekanan cash flow sebelum backend dibuat.",
    dummyOnly: "Dummy Simulation",
    dummyOnlyDescription: "Tombol dan angka payroll saat ini hanya untuk validasi UI/UX. Logic final nanti dipindah ke backend.",
  },


  recruitment: {
    header: "Recruitment Center",
    subheader: "Buat karyawan AI manual, buka lowongan, dan review pelamar yang tertarik berdasarkan kualitas perusahaan.",
    recruitmentCredits: "Kredit Rekrutmen",
    hiringAttractiveness: "Daya Tarik Hiring",
    openPositions: "Lowongan Aktif",
    openPositionsHelper: "Campaign hiring yang aktif",
    applicantQuality: "Kualitas Pelamar",
    applicantQualityHelper: "Rata-rata kekuatan applicant",
    companyPopularity: "Popularitas Perusahaan",
    companyPopularityHelper: "Seberapa menarik perusahaanmu",
    pendingInterviews: "Interview Pending",
    pendingInterviewsHelper: "Butuh keputusan HR",
    salaryCompetitiveness: "Kompetitif Salary",
    salaryCompetitivenessHelper: "Kekuatan offer di market",
    addCustomEmployee: "Tambah Karyawan Manual",
    addCustomEmployeeDescription: "Isi data dasar karyawan. UI akan generate dummy stat AI dan mood supaya karyawan bisa dipreview sebelum backend dibuat.",
    aiEmployeePreview: "Preview Karyawan AI",
    fullName: "Nama Lengkap",
    nickname: "Nickname",
    department: "Departemen",
    role: "Role / Posisi",
    startingSalary: "Gaji Awal",
    personalityHint: "Hint Personality",
    personalityCalm: "Calm",
    personalityAmbitious: "Ambitious",
    personalityStrict: "Strict",
    personalitySocial: "Social",
    generatedStats: "Generated Stats",
    dummyGenerated: "Dummy dari form",
    createEmployee: "Create Employee",
    openJobPosition: "Buka Lowongan",
    openJobPositionDescription: "Aktifkan campaign hiring. Pelamar muncul dari sistem dan kualitasnya dipengaruhi reputasi, payroll trust, salary, dan popularitas.",
    activateOpening: "Aktifkan Lowongan",
    openActive: "Lowongan Aktif",
    paused: "Paused",
    urgency: "Urgency",
    applicants: "Pelamar",
    daysOpen: "Hari Dibuka",
    hiringStyle: "Hiring Style",
    status: "Status",
    companyAttractiveness: "Daya Tarik Perusahaan",
    forecast: "Forecast",
    applicantPool: "Applicant Pool",
    applicantPoolDescription: "Pelamar yang masuk karena lowongan sedang aktif.",
    applicantPoolPaused: "Lowongan sedang pause. Hanya kandidat talent pool yang ditampilkan.",
    skill: "Skill",
    mood: "Mood",
    motivation: "Motivasi",
    discipline: "Disiplin",
    performance: "Performa",
    cultureFit: "Culture Fit",
    risk: "Risiko",
    resignationRisk: "Risiko Resign",
    salaryExpectation: "Ekspektasi Salary",
    interview: "Interview",
    hire: "Hire",
    reject: "Reject",
    dummyOnly: "Dummy Simulation",
    dummyOnlyDescription: "Form recruitment, action applicant, dan generated stats saat ini hanya UI. Generator applicant dan pembuatan employee final nanti pindah ke backend.",
  },
} as const;
